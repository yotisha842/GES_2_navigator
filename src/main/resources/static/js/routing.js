// ============================================================================
// routing.js — отрисовка маршрута поверх 3D-модели: линия-«труба» через здание
// от старта к цели, с подъёмом по лестницам/лифтам между уровнями.
// ============================================================================

import * as THREE from 'three';

let routeGroup = null;     // текущая группа маршрута в сцене
let mover = null;          // движущийся «бегунок» вдоль маршрута
let curveRef = null;       // текущая кривая
let moverT = 0;            // прогресс бегунка 0..1

/**
 * Рисует маршрут по шагам из API.
 *
 * @param {THREE.Scene} scene      сцена
 * @param {Array} steps            шаги маршрута (zoneId, levelNumber, geometry)
 * @param {Map<number, number>} elevByLevelNumber высота уровня по его номеру
 */
export function drawRoute(scene, steps, elevByLevelNumber) {
    clearRoute(scene);
    if (!steps || steps.length === 0) return;

    routeGroup = new THREE.Group();
    routeGroup.name = 'route';

    // Точки маршрута: центр зоны на высоте её уровня + смещение.
    const points = steps.map(s => {
        const elev = elevByLevelNumber.get(s.levelNumber) ?? 0;
        return new THREE.Vector3(s.geometry.x, elev + 3, s.geometry.z);
    });

    // Сглаженная кривая через точки.
    const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.4);
    curveRef = curve;
    const divisions = Math.max(40, points.length * 16);

    const tube = new THREE.Mesh(
        new THREE.TubeGeometry(curve, divisions, 0.7, 10, false),
        new THREE.MeshStandardMaterial({
            color: '#2E6BB0', emissive: '#2E6BB0', emissiveIntensity: 0.5, roughness: 0.4,
        })
    );
    routeGroup.add(tube);

    // Узловые точки маршрута.
    const nodeMat = new THREE.MeshStandardMaterial({ color: '#2E6BB0', roughness: 0.5 });
    points.forEach((p, i) => {
        if (i === 0 || i === points.length - 1) return;
        const node = new THREE.Mesh(new THREE.SphereGeometry(1.0, 14, 12), nodeMat);
        node.position.copy(p);
        routeGroup.add(node);
    });

    // Маркеры старта (зелёный) и цели (синий, крупнее).
    routeGroup.add(makeMarker(points[0], '#7A8C4E', 1.6));
    routeGroup.add(makeMarker(points[points.length - 1], '#2E6BB0', 2.0));

    // «Бегунок», едущий вдоль маршрута.
    mover = new THREE.Mesh(
        new THREE.SphereGeometry(1.2, 16, 14),
        new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#2E6BB0', emissiveIntensity: 0.8 })
    );
    routeGroup.add(mover);
    moverT = 0;

    scene.add(routeGroup);
}

/**
 * Анимация бегунка (вызывать каждый кадр).
 */
export function updateRoute() {
    if (!mover || !curveRef) return;
    moverT = (moverT + 0.0035) % 1;
    curveRef.getPointAt(moverT, mover.position);
}

/**
 * Удаляет текущий маршрут из сцены.
 *
 * @param {THREE.Scene} scene сцена
 */
export function clearRoute(scene) {
    if (routeGroup) {
        scene.remove(routeGroup);
        routeGroup.traverse(obj => {
            if (obj.geometry) obj.geometry.dispose();
            if (obj.material) obj.material.dispose();
        });
        routeGroup = null;
    }
    mover = null;
    curveRef = null;
}

/**
 * Маркер-«булавка»: шар на ножке.
 */
function makeMarker(pos, color, size) {
    const g = new THREE.Group();
    const ball = new THREE.Mesh(
        new THREE.SphereGeometry(size, 16, 14),
        new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.4, roughness: 0.4 })
    );
    ball.position.set(pos.x, pos.y + size + 2, pos.z);
    g.add(ball);
    const stem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.18, size + 2, 8),
        new THREE.MeshStandardMaterial({ color, roughness: 0.6 })
    );
    stem.position.set(pos.x, pos.y + (size + 2) / 2, pos.z);
    g.add(stem);
    return g;
}
