// ============================================================================
// scene.js — инициализация Three.js: сцена, камера, свет, OrbitControls.
// На шаге 5 здесь только пустая сцена с сеткой; здание и зоны добавятся позже.
// ============================================================================

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/**
 * Создаёт сцену и запускает цикл рендера.
 *
 * @param {HTMLElement} container DOM-элемент для канваса
 * @returns {{scene: THREE.Scene, camera: THREE.PerspectiveCamera,
 *            renderer: THREE.WebGLRenderer, controls: OrbitControls}}
 */
export function initScene(container) {
    const width = container.clientWidth;
    const height = container.clientHeight;

    // Сцена с мягким индустриальным светом.
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#FFFFFF');
    scene.fog = new THREE.Fog('#FFFFFF', 320, 620);

    // Камера: изометрический ракурс на длинный корпус.
    const camera = new THREE.PerspectiveCamera(50, width / height, 0.1, 2000);
    camera.position.set(150, 110, 150);

    // Рендерер.
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(renderer.domElement);

    // Управление камерой.
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.08;
    controls.target.set(75, 4, 0);
    controls.maxPolarAngle = Math.PI / 2.05; // не уходить под пол
    controls.minDistance = 40;
    controls.maxDistance = 480;
    controls.update();

    // Освещение: дневной свет сквозь стеклянную кровлю.
    const ambient = new THREE.AmbientLight('#ffffff', 0.85);
    scene.add(ambient);

    const sun = new THREE.DirectionalLight('#ffffff', 1.1);
    sun.position.set(120, 200, 90);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 10;
    sun.shadow.camera.far = 600;
    sun.shadow.camera.left = -200;
    sun.shadow.camera.right = 200;
    sun.shadow.camera.top = 200;
    sun.shadow.camera.bottom = -200;
    scene.add(sun);

    const fill = new THREE.DirectionalLight('#dbe6f0', 0.35);
    fill.position.set(-100, 80, -120);
    scene.add(fill);

    // Земля как ориентир. Полупрозрачная — чтобы был виден уровень −1 под ней.
    const ground = new THREE.Mesh(
        new THREE.PlaneGeometry(600, 400),
        new THREE.MeshStandardMaterial({
            color: '#F2F2F2', roughness: 1, transparent: true, opacity: 0.4,
        })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(75, -0.05, 0);
    ground.receiveShadow = true;
    scene.add(ground);

    const grid = new THREE.GridHelper(600, 60, '#D6D6D6', '#EAEAEA');
    grid.position.set(75, 0, 0);
    scene.add(grid);

    // Ресайз.
    function onResize() {
        const w = container.clientWidth;
        const h = container.clientHeight;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
    }
    window.addEventListener('resize', onResize);

    // Колбэки, вызываемые каждый кадр (подписка из main.js).
    const frameCallbacks = [];

    // Цикл рендера.
    function animate() {
        requestAnimationFrame(animate);
        controls.update();
        for (const cb of frameCallbacks) cb();
        renderer.render(scene, camera);
    }
    animate();

    return {
        scene, camera, renderer, controls,
        onFrame: (fn) => frameCallbacks.push(fn),
    };
}
