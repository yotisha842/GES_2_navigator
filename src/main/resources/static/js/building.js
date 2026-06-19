// ============================================================================
// building.js — загрузка готовой 3D-модели фасада ГЭС-2 из GLB-файла.
// Раньше корпус строился процедурно из примитивов Three.js — этот код временно
// закомментирован ниже (см. блок «ПРОЦЕДУРНАЯ МОДЕЛЬ»). Сейчас вместо него
// подгружается реальная модель фасада: /models/facade.glb.
// Система координат зон сохраняется: X вдоль здания (~0..150), Z поперёк (±17).
// ============================================================================

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';

// Целевые габариты, под которые подгоняем модель (метры).
const TARGET_LENGTH = 150; // длина корпуса вдоль самой длинной горизонтальной оси
const CENTER_X = 75;

/**
 * Создаёт здание (группу) и асинхронно загружает в неё GLB-модель фасада.
 * Группа возвращается сразу, модель добавляется по готовности загрузки.
 *
 * @param {THREE.Scene} scene сцена
 * @param {(model: THREE.Object3D) => void} [onLoad] колбэк после загрузки модели
 * @returns {THREE.Group} группа объектов здания
 */
export function createBuilding(scene, onLoad) {
    const building = new THREE.Group();
    building.name = 'building';
    scene.add(building);

    const loader = new GLTFLoader();
    // Модель сжата Draco (KHR_draco_mesh_compression) — подключаем декодер.
    const draco = new DRACOLoader();
    draco.setDecoderPath('https://unpkg.com/three@0.160.0/examples/jsm/libs/draco/');
    loader.setDRACOLoader(draco);
    loader.load(
        '/models/facade.glb',
        (gltf) => {
            const model = gltf.scene;
            model.name = 'facade';

            // Логируем исходные габариты модели (в её собственных единицах).
            const rawBox = new THREE.Box3().setFromObject(model);
            const rawSize = rawBox.getSize(new THREE.Vector3());
            console.log('[facade] исходный размер модели (x,y,z):',
                rawSize.x.toFixed(3), rawSize.y.toFixed(3), rawSize.z.toFixed(3));

            // Подгоняем размер и положение модели под систему координат зон:
            // самая длинная горизонтальная ось → TARGET_LENGTH, центр в (75, 0).
            const horizontalSpan = Math.max(rawSize.x, rawSize.z) || 1;
            const scale = TARGET_LENGTH / horizontalSpan;
            model.scale.setScalar(scale);

            // Пересчитываем bbox после масштабирования и ставим модель на «землю».
            const box2 = new THREE.Box3().setFromObject(model);
            const center2 = box2.getCenter(new THREE.Vector3());
            model.position.x += CENTER_X - center2.x;
            model.position.z += 0 - center2.z;
            model.position.y += 0 - box2.min.y;

            model.traverse((obj) => {
                if (obj.isMesh) {
                    obj.castShadow = true;
                    obj.receiveShadow = true;
                    // Переводим материалы фасада в чёрно-бело-серую гамму.
                    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
                    for (const m of mats) desaturateMaterial(m);
                }
            });

            building.add(model);
            building.userData.model = model;
            if (typeof onLoad === 'function') onLoad(model);
        },
        undefined,
        (err) => {
            console.error('Не удалось загрузить модель фасада /models/facade.glb:', err);
            if (typeof onLoad === 'function') onLoad(null);
        }
    );

    return building;
}

/** Яркость цвета (относительная светимость) для перевода в серый. */
function luminance(c) {
    return 0.299 * c.r + 0.587 * c.g + 0.114 * c.b;
}

/**
 * Обесцвечивает материал: цвет и свечение → серый по яркости, цветные
 * текстуры (map/emissiveMap) перерисовываются в оттенки серого через canvas.
 *
 * @param {THREE.Material} mat материал
 */
function desaturateMaterial(mat) {
    if (!mat) return;
    if (mat.color) {
        const l = luminance(mat.color);
        mat.color.setRGB(l, l, l);
    }
    if (mat.emissive) {
        const l = luminance(mat.emissive);
        mat.emissive.setRGB(l, l, l);
    }
    // Лёгкий нейтральный металл/шероховатость, чтобы блики не «играли» цветом.
    if (mat.metalness !== undefined) mat.metalness = Math.min(mat.metalness, 0.1);
    grayscaleTexture(mat.map);
    grayscaleTexture(mat.emissiveMap);
    mat.needsUpdate = true;
}

/**
 * Перерисовывает текстуру в градации серого (на месте, через canvas).
 *
 * @param {THREE.Texture} tex текстура или null
 */
function grayscaleTexture(tex) {
    if (!tex || !tex.image) return;
    const img = tex.image;
    const w = img.width || img.videoWidth;
    const h = img.height || img.videoHeight;
    if (!w || !h) return;
    try {
        const cv = document.createElement('canvas');
        cv.width = w;
        cv.height = h;
        const ctx = cv.getContext('2d');
        ctx.drawImage(img, 0, 0, w, h);
        const data = ctx.getImageData(0, 0, w, h);
        const a = data.data;
        for (let i = 0; i < a.length; i += 4) {
            const l = 0.299 * a[i] + 0.587 * a[i + 1] + 0.114 * a[i + 2];
            a[i] = a[i + 1] = a[i + 2] = l;
        }
        ctx.putImageData(data, 0, 0);
        tex.image = cv;
        tex.needsUpdate = true;
    } catch (e) {
        // Если текстуру нельзя прочитать (CORS и т.п.) — оставляем как есть.
        console.warn('Не удалось обесцветить текстуру фасада:', e);
    }
}

/**
 * Управляет прозрачностью фасада (всех мешей загруженной модели).
 * Используется для авто-растворения при приближении камеры.
 *
 * @param {THREE.Group} building группа здания
 * @param {number} k множитель прозрачности 0..1 (0 — полностью скрыт)
 */
export function setFacadeOpacity(building, k) {
    building.traverse((child) => {
        if (!child.isMesh || !child.material) return;
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        for (const mat of materials) {
            // Базовую непрозрачность запоминаем на материале (важно для общих материалов).
            if (mat.userData.baseOpacity === undefined) {
                mat.userData.baseOpacity = mat.opacity;
                mat.transparent = true;
            }
            const op = THREE.MathUtils.clamp(mat.userData.baseOpacity * k, 0, 1);
            mat.opacity = op;
        }
        const firstMat = materials[0];
        child.visible = firstMat.opacity > 0.01;
    });
}

/* ============================================================================
 * ПРОЦЕДУРНАЯ МОДЕЛЬ (временно отключена — заменена на GLB-фасад).
 * Силуэт по референс-модели: длинный корпус, двускатная кровля с «фонарём»,
 * 4 центральные синие трубы (2×2), торцевые ризалиты, шпиль на торце, роща.
 * ----------------------------------------------------------------------------
 *
 * // Габариты корпуса (метры).
 * const LENGTH = 150;   // вдоль X
 * const WIDTH = 34;     // вдоль Z
 * const WALL_H = 14;    // высота стен
 * const CENTER_X = 75;
 *
 * export function createBuilding(scene) {
 *     const building = new THREE.Group();
 *     building.name = 'building';
 *
 *     const glass = new THREE.MeshStandardMaterial({
 *         color: '#C9D3DB', transparent: true, opacity: 0.12,
 *         roughness: 0.1, metalness: 0.0, side: THREE.DoubleSide,
 *     });
 *     const wall = new THREE.MeshStandardMaterial({ color: '#DBE0E4', roughness: 0.9 });
 *     const risalit = new THREE.MeshStandardMaterial({ color: '#CCD2D7', roughness: 0.85 });
 *     const roofGlass = new THREE.MeshStandardMaterial({
 *         color: '#AEBDC8', transparent: true, opacity: 0.28, roughness: 0.2, side: THREE.DoubleSide,
 *     });
 *     const chimneyMat = new THREE.MeshStandardMaterial({ color: '#2E6BB0', roughness: 0.5, metalness: 0.1 });
 *     const spireMat = new THREE.MeshStandardMaterial({ color: '#9AA3AB', roughness: 0.7 });
 *
 *     // --- Стеклянная оболочка корпуса ---
 *     const shell = new THREE.Mesh(new THREE.BoxGeometry(LENGTH, WALL_H, WIDTH), glass);
 *     shell.position.set(CENTER_X, WALL_H / 2, 0);
 *     building.add(shell);
 *
 *     // Невысокий цоколь-фасад (читается как объём здания).
 *     const base = new THREE.Mesh(new THREE.BoxGeometry(LENGTH, WALL_H * 0.62, WIDTH), wall);
 *     base.material = base.material.clone();
 *     base.material.transparent = true;
 *     base.material.opacity = 0.5;
 *     base.position.set(CENTER_X, WALL_H * 0.31, 0);
 *     base.castShadow = true;
 *     base.receiveShadow = true;
 *     building.add(base);
 *
 *     // --- Двускатная кровля (треугольная призма вдоль X) ---
 *     const roofShape = new THREE.Shape();
 *     roofShape.moveTo(-WIDTH / 2, 0);
 *     roofShape.lineTo(WIDTH / 2, 0);
 *     roofShape.lineTo(0, 7);
 *     roofShape.lineTo(-WIDTH / 2, 0);
 *     const roofGeo = new THREE.ExtrudeGeometry(roofShape, { depth: LENGTH, bevelEnabled: false });
 *     roofGeo.translate(0, 0, -LENGTH / 2);
 *     const roof = new THREE.Mesh(roofGeo, roofGlass);
 *     roof.rotation.y = Math.PI / 2;
 *     roof.position.set(CENTER_X, WALL_H, 0);
 *     building.add(roof);
 *
 *     // --- Приподнятый «фонарь» по гребню (clerestory) ---
 *     const monitor = new THREE.Mesh(new THREE.BoxGeometry(LENGTH - 6, 3.5, 11), roofGlass.clone());
 *     monitor.position.set(CENTER_X, WALL_H + 3.2, 0);
 *     building.add(monitor);
 *     const monitorRoofShape = new THREE.Shape();
 *     monitorRoofShape.moveTo(-6, 0);
 *     monitorRoofShape.lineTo(6, 0);
 *     monitorRoofShape.lineTo(0, 2.4);
 *     monitorRoofShape.lineTo(-6, 0);
 *     const monitorRoofGeo = new THREE.ExtrudeGeometry(monitorRoofShape, { depth: LENGTH - 6, bevelEnabled: false });
 *     monitorRoofGeo.translate(0, 0, -(LENGTH - 6) / 2);
 *     const monitorRoof = new THREE.Mesh(monitorRoofGeo, roofGlass.clone());
 *     monitorRoof.rotation.y = Math.PI / 2;
 *     monitorRoof.position.set(CENTER_X, WALL_H + 4.9, 0);
 *     building.add(monitorRoof);
 *
 *     // --- Торцевые ризалиты ---
 *     const leftRisalit = new THREE.Mesh(new THREE.BoxGeometry(16, WALL_H + 2, WIDTH + 2), risalit);
 *     leftRisalit.position.set(4, (WALL_H + 2) / 2, 0);
 *     leftRisalit.castShadow = true;
 *     building.add(leftRisalit);
 *
 *     const rightRisalit = new THREE.Mesh(new THREE.BoxGeometry(14, WALL_H + 3, WIDTH + 2), risalit);
 *     rightRisalit.position.set(147, (WALL_H + 3) / 2, 0);
 *     rightRisalit.castShadow = true;
 *     building.add(rightRisalit);
 *
 *     // --- Шпиль на правом торце (характерная башенка) ---
 *     const towerBox = new THREE.Mesh(new THREE.BoxGeometry(8, 6, 8), risalit);
 *     towerBox.position.set(147, WALL_H + 3 + 3, 13);
 *     building.add(towerBox);
 *     const spire = new THREE.Mesh(new THREE.ConeGeometry(3.4, 13, 6), spireMat);
 *     spire.position.set(147, WALL_H + 3 + 6 + 6.5, 13);
 *     building.add(spire);
 *     const spireTip = new THREE.Mesh(new THREE.ConeGeometry(0.4, 4, 6), spireMat);
 *     spireTip.position.set(147, WALL_H + 3 + 6 + 13 + 1, 13);
 *     building.add(spireTip);
 *
 *     // --- 4 синие трубы в центре (2×2) ---
 *     const chimneyPositions = [
 *         [72, -4], [72, 4], [82, -4], [82, 4],
 *     ];
 *     const chimneyHeight = 40;
 *     for (const [cx, cz] of chimneyPositions) {
 *         const chimney = new THREE.Mesh(
 *             new THREE.CylinderGeometry(1.1, 1.3, chimneyHeight, 20),
 *             chimneyMat
 *         );
 *         chimney.position.set(cx, WALL_H + chimneyHeight / 2 - 2, cz);
 *         chimney.castShadow = true;
 *         building.add(chimney);
 *     }
 *
 *     // --- Берёзовая роща (наклонная плита + ряды берёз) ---
 *     building.add(createGrove());
 *
 *     scene.add(building);
 *     return building;
 * }
 *
 * function createGrove() {
 *     const grove = new THREE.Group();
 *     grove.name = 'grove';
 *
 *     const plate = new THREE.Mesh(
 *         new THREE.PlaneGeometry(70, 22),
 *         new THREE.MeshStandardMaterial({ color: '#7A8C4E', roughness: 1 })
 *     );
 *     plate.rotation.x = -Math.PI / 2;
 *     plate.rotation.z = 0;
 *     plate.position.set(110, 0.1, 30);
 *     grove.add(plate);
 *
 *     const trunkMat = new THREE.MeshStandardMaterial({ color: '#E8E8E2', roughness: 0.9 });
 *     const crownMat = new THREE.MeshStandardMaterial({ color: '#8DA85C', roughness: 1 });
 *     for (let i = 0; i < 48; i++) {
 *         const tx = 110 + (Math.random() - 0.5) * 64;
 *         const tz = 30 + (Math.random() - 0.5) * 18;
 *         const h = 5 + Math.random() * 3;
 *         const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, h, 6), trunkMat);
 *         trunk.position.set(tx, h / 2, tz);
 *         grove.add(trunk);
 *         const crown = new THREE.Mesh(new THREE.SphereGeometry(1.1, 6, 5), crownMat);
 *         crown.position.set(tx, h + 0.6, tz);
 *         grove.add(crown);
 *     }
 *     return grove;
 * }
 * ==========================================================================*/
