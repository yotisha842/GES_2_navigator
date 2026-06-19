// ============================================================================
// zones.js — отрисовка уровней как ПЛОСКИХ ЭТАЖЕЙ + кликабельных сегментов.
//
// Логика (как у «Зотова», но в прямоугольной раскладке ГЭС-2):
//   • каждый уровень = тонкая монолитная плита-пол на своей высоте;
//   • каждая зона = плоский сегмент (тонкая плитка) заподлицо на плите,
//     окрашенный по типу, кликабельный (Raycaster), с контуром.
// Никаких объёмных «кубиков» — всё плоское, этаж читается как единая плоскость.
// Каждый сегмент хранит userData с данными зоны — для hover, попапа, маршрута.
// ============================================================================

import * as THREE from 'three';

// Габариты плиты-этажа (footprint корпуса; согласовано с building.js).
const PLATE_LENGTH = 150;   // вдоль X
const PLATE_WIDTH = 34;     // вдоль Z
const PLATE_CENTER_X = 75;

const PLATE_THICKNESS = 0.3; // толщина плиты-пола
const TILE_THICKNESS = 0.6;  // толщина плоского сегмента-зоны

/**
 * Рисует уровни (плоские плиты) и зоны (плоские сегменты), группируя по уровням.
 *
 * @param {THREE.Scene} scene  сцена
 * @param {Array} levels       уровни (с elevationMeters, heightMeters, color)
 * @param {Array} zones        зоны (с x, z, width, depth, color, levelId…)
 * @returns {{group: THREE.Group, levelGroups: Map<number, THREE.Group>,
 *            meshes: Map<number, THREE.Mesh>}}
 */
export function renderZones(scene, levels, zones) {
    const group = new THREE.Group();
    group.name = 'zones';

    const levelById = new Map(levels.map(l => [l.id, l]));
    const levelGroups = new Map();

    // --- Плита-этаж на каждый уровень (плоская монолитная плоскость) ---
    for (const level of levels) {
        const g = new THREE.Group();
        g.name = `level_${level.number}`;
        g.userData = { levelNumber: level.number, levelId: level.id };
        levelGroups.set(level.number, g);
        group.add(g);

        const plate = makePlate(level);
        g.add(plate);
    }

    const meshes = new Map();

    // --- Зоны: плоские сегменты поверх плиты своего уровня ---
    for (const zone of zones) {
        const level = levelById.get(zone.levelId);
        if (!level) continue;

        // Высота сегмента: чуть выше верха плиты, заподлицо.
        const y = level.elevationMeters + PLATE_THICKNESS / 2 + TILE_THICKNESS / 2;

        const geo = new THREE.BoxGeometry(zone.width, TILE_THICKNESS, zone.depth);
        const mat = new THREE.MeshStandardMaterial({
            color: zone.color || '#B9C6CE',
            transparent: true,
            opacity: 0.92,
            roughness: 0.85,
            metalness: 0.0,
        });
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.set(zone.x, y, zone.z);
        mesh.castShadow = false;
        mesh.receiveShadow = true;
        mesh.userData = {
            zoneId: zone.id,
            type: zone.type,
            name: zone.name,
            description: zone.description || '',
            accessible: zone.accessible,
            levelNumber: zone.levelNumber,
            isZone: true,
            baseColor: zone.color || '#B9C6CE',
            baseOpacity: mat.opacity,
        };

        // Контур сегмента — для читаемости границ зон.
        const edges = new THREE.LineSegments(
            new THREE.EdgesGeometry(geo),
            new THREE.LineBasicMaterial({ color: '#1A1A1A', transparent: true, opacity: 0.18 })
        );
        mesh.add(edges);

        if (zone.rotationDeg) {
            mesh.rotation.y = -THREE.MathUtils.degToRad(zone.rotationDeg);
        }

        levelGroups.get(level.number).add(mesh);
        meshes.set(zone.id, mesh);
    }

    scene.add(group);
    return { group, levelGroups, meshes };
}

/**
 * Плита-этаж: тонкая монолитная плоскость на высоте уровня.
 * Слегка прозрачна, чтобы окрашенные сегменты-зоны читались поверх неё.
 *
 * @param {Object} level уровень
 * @returns {THREE.Mesh}
 */
function makePlate(level) {
    const geo = new THREE.BoxGeometry(PLATE_LENGTH, PLATE_THICKNESS, PLATE_WIDTH);
    const mat = new THREE.MeshStandardMaterial({
        color: level.color || '#C9D3DB',
        transparent: true,
        opacity: 0.34,
        roughness: 0.95,
        metalness: 0.0,
    });
    const plate = new THREE.Mesh(geo, mat);
    plate.position.set(PLATE_CENTER_X, level.elevationMeters, 0);
    plate.receiveShadow = true;
    // Участвует в подсветке уровней (applyLevelFocus читает baseOpacity).
    plate.userData = { isPlate: true, levelNumber: level.number, baseOpacity: mat.opacity };

    // Тонкий контур плиты — подчёркивает границу этажа.
    const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(geo),
        new THREE.LineBasicMaterial({ color: '#1A1A1A', transparent: true, opacity: 0.1 })
    );
    plate.add(edges);

    return plate;
}
