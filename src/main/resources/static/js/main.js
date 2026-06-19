// ============================================================================
// main.js — точка входа фронтенда «ГЭС-2 Навигатор».
// Сцена + здание + зоны из API; наведение/клик по зонам; построение маршрута
// линией поверх модели; авто-растворение фасада при приближении.
// ============================================================================

import * as THREE from 'three';
import { initScene } from './scene.js';
import { createBuilding, setFacadeOpacity } from './building.js';
import { renderZones } from './zones.js';
import { drawRoute, updateRoute, clearRoute } from './routing.js';
import * as ui from './ui.js';
import * as api from './api.js';

const container = document.getElementById('scene-container');
const loader = document.getElementById('loader');
const levelSwitcher = document.getElementById('level-switcher');
const infoPanel = document.getElementById('info-panel');
const infoClose = document.getElementById('info-close');
const tooltip = document.getElementById('tooltip');
const aiBtn = document.getElementById('ai-btn');
const afishaBtn = document.getElementById('afisha-btn');
const searchInput = document.getElementById('search-input');

// Глобальный контекст приложения.
const app = {
    three: null,
    building: null,
    zones: null,            // { group, levelGroups, meshes }
    levels: [],
    elevByLevel: new Map(), // номер уровня → высота
    startZoneId: 8,         // по умолчанию старт от Площади (вход)
    accessibleOnly: false,
    facadeMode: 'auto',     // 'ghost' (контур) | 'auto' (виден, тает при зуме) | 'off' (скрыт)
    focusLevel: null,       // выбранный уровень (для подсветки)
    currentRoute: null,     // { from, to } или { multi:[...] }
    plan: new Set(),        // зоны в плане визита
    events: [],             // ближайшие события
    hovered: null,
    cam: null,              // состояние анимации камеры
};

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();

/**
 * Инициализация приложения.
 */
async function boot() {
    app.three = initScene(container);
    app.building = createBuilding(app.three.scene);

    try {
        const [levels, zones, events] = await Promise.all([
            api.getLevels(), api.getZones(), api.getUpcomingEvents(),
        ]);
        app.levels = levels;
        app.elevByLevel = new Map(levels.map(l => [l.number, l.elevationMeters]));
        // Отрисовка зон (внутрянка) временно отключена — на сцене только GLB-фасад.
        // app.zones = renderZones(app.three.scene, levels, zones);
        app.zones = null;
        app.events = events;
        renderLevelSwitcher(levels);
    } catch (err) {
        console.error('Не удалось загрузить данные навигатора:', err);
    }

    bindEvents();

    // Покадровые обновления: фасад + анимация маршрута + наезд камеры.
    app.three.onFrame(() => {
        updateFacade();
        updateRoute();
        updateCamAnim();
    });

    hideLoader();
}

// ---------------------------------------------------------------------------
// События ввода
// ---------------------------------------------------------------------------
function bindEvents() {
    const canvas = app.three.renderer.domElement;
    canvas.addEventListener('pointermove', onPointerMove);
    canvas.addEventListener('click', onClick);

    infoClose.addEventListener('click', () => ui.closePanel());

    // Афиша / программа.
    afishaBtn.addEventListener('click', () => openAfisha());

    // ИИ-ассистент.
    aiBtn.addEventListener('click', () => openAssistant());

    // Поиск по Enter.
    searchInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') doSearch(searchInput.value);
    });
}

/** Открыть панель ИИ-ассистента (сценарии визита + свободный вопрос). */
function openAssistant() {
    ui.showAssistant({
        onScenario: (name) => runScenario(name),
        onAsk: (text) => doSearch(text),
    });
}

// ---------------------------------------------------------------------------
// Сценарии визита
// ---------------------------------------------------------------------------
function runScenario(name, btn) {
    switch (name) {
        case 'Доступная среда':
            app.accessibleOnly = !app.accessibleOnly;
            if (btn) btn.classList.toggle('mode-btn--active', app.accessibleOnly);
            rerouteCurrent();
            break;
        case 'Я впервые':
            // Обзорный маршрут по ключевым пространствам.
            buildMulti([9, 27, 1, 12]);
            break;
        case 'На мероприятие':
            openAfisha('Афиша: все события');
            break;
        case 'С детьми': {
            // Афиша детских программ (Ателье, детские события).
            const kids = app.events.filter(e => e.type === 'KIDS' || e.type === 'WORKSHOP');
            openAfisha('Детям', kids.length ? kids : app.events);
            break;
        }
        default:
            break;
    }
}

/** Координаты указателя в NDC. */
function setPointer(event) {
    const rect = app.three.renderer.domElement.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
}

/** Возвращает первый пересечённый меш зоны. */
function pickZone() {
    raycaster.setFromCamera(pointer, app.three.camera);
    const meshes = app.zones ? Array.from(app.zones.meshes.values()) : [];
    const hits = raycaster.intersectObjects(meshes, false);
    return hits.length ? hits[0].object : null;
}

function onPointerMove(event) {
    setPointer(event);
    const mesh = pickZone();

    if (app.hovered && app.hovered !== mesh) {
        unhighlight(app.hovered);
        app.hovered = null;
        tooltip.classList.add('tooltip--hidden');
    }
    if (mesh && app.hovered !== mesh) {
        app.hovered = mesh;
        highlight(mesh);
    }
    if (mesh) {
        tooltip.textContent = mesh.userData.name;
        tooltip.style.left = `${event.clientX}px`;
        tooltip.style.top = `${event.clientY}px`;
        tooltip.classList.remove('tooltip--hidden');
        container.style.cursor = 'pointer';
    } else {
        container.style.cursor = 'default';
    }
}

function onClick(event) {
    setPointer(event);
    const mesh = pickZone();
    if (!mesh) return;
    const z = mesh.userData;
    ui.showZonePopup(z, {
        isStart: z.zoneId === app.startZoneId,
        onSetStart: (id) => {
            app.startZoneId = id;
            ui.showZonePopup(z, { isStart: true, onSetStart: () => {}, onRouteTo });
        },
        onRouteTo,
    });
}

function onRouteTo(toId) {
    doRoute(app.startZoneId, toId);
}

// ---------------------------------------------------------------------------
// Маршрут
// ---------------------------------------------------------------------------
async function doRoute(fromId, toId) {
    if (fromId === toId) {
        alert('Старт и цель совпадают. Выберите другое пространство или смените точку старта.');
        return;
    }
    try {
        const route = await api.postRoute(fromId, toId, app.accessibleOnly);
        showRoute(route);
        app.currentRoute = { type: 'single', from: fromId, to: toId };
        ui.showRouteSteps(route, {
            fromName: zoneName(fromId),
            toName: zoneName(toId),
            accessibleOnly: app.accessibleOnly,
        });
    } catch (err) {
        console.error(err);
        alert('Не удалось построить маршрут: ' + err.message);
    }
}

/** Маршрут через несколько целей (план визита / сценарии). */
async function buildMulti(targetIds) {
    const targets = targetIds.filter(id => id !== app.startZoneId);
    if (!targets.length) return;
    try {
        const route = await api.postRouteMulti(app.startZoneId, targets, true, app.accessibleOnly);
        showRoute(route);
        app.currentRoute = { type: 'multi', from: app.startZoneId, targets };
        ui.showRouteSteps(route, {
            fromName: zoneName(app.startZoneId),
            toName: `${targets.length} точек`,
            accessibleOnly: app.accessibleOnly,
        });
    } catch (err) {
        console.error(err);
        alert('Не удалось построить план визита: ' + err.message);
    }
}

/** Отрисовать маршрут в сцене и навести камеру. */
function showRoute(route) {
    drawRoute(app.three.scene, route.steps, app.elevByLevel);
    focusRoute(routePoints(route.steps));
}

/** Перестроить текущий маршрут (после смены режима доступной среды). */
function rerouteCurrent() {
    if (!app.currentRoute) return;
    if (app.currentRoute.type === 'single') doRoute(app.currentRoute.from, app.currentRoute.to);
    else buildMulti(app.currentRoute.targets);
}

function zoneName(id) {
    const m = app.zones?.meshes.get(id);
    return m ? m.userData.name : `Зона ${id}`;
}

// ---------------------------------------------------------------------------
// Афиша / программа и план визита
// ---------------------------------------------------------------------------
function openAfisha(title, eventsOverride) {
    ui.showEvents(eventsOverride || app.events, {
        title: title || 'Ближайшие события',
        planIds: app.plan,
        onRouteToZone: (zoneId) => doRoute(app.startZoneId, zoneId),
        onTogglePlan: (zoneId) => {
            if (app.plan.has(zoneId)) app.plan.delete(zoneId);
            else app.plan.add(zoneId);
            openAfisha(title, eventsOverride); // перерисовать список
        },
        onBuildPlan: () => buildMulti([...app.plan]),
    });
}

// ---------------------------------------------------------------------------
// Поиск
// ---------------------------------------------------------------------------
async function doSearch(q) {
    const query = (q || '').trim();
    if (!query) return;
    try {
        const result = await api.search(query);
        ui.showSearchResults(result, {
            onRouteToZone: (zoneId) => doRoute(app.startZoneId, zoneId),
            onFocusZone: (zoneId) => focusZone(zoneId),
        });
    } catch (err) {
        console.error(err);
    }
}

/** Навести камеру на конкретную зону и подсветить её. */
function focusZone(zoneId) {
    const mesh = app.zones?.meshes.get(zoneId);
    if (!mesh) return;
    const p = mesh.position;
    focusRoute([new THREE.Vector3(p.x, p.y, p.z)]);
    highlight(mesh);
    setTimeout(() => unhighlight(mesh), 1500);
}

// ---------------------------------------------------------------------------
// Анимация камеры (плавный наезд на маршрут / зону)
// ---------------------------------------------------------------------------
function routePoints(steps) {
    return steps.map(s => {
        const elev = app.elevByLevel.get(s.levelNumber) ?? 0;
        return new THREE.Vector3(s.geometry.x, elev + 3, s.geometry.z);
    });
}

function focusRoute(points) {
    if (!points.length) return;
    const box = new THREE.Box3().setFromPoints(points);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3()).length();
    const distance = THREE.MathUtils.clamp(size * 1.3 + 36, 70, 320);

    const cam = app.three.camera;
    const ctr = app.three.controls;
    let dir = cam.position.clone().sub(ctr.target);
    if (dir.lengthSq() < 1) dir.set(1, 0.8, 1);
    dir.normalize();
    const toPos = center.clone().add(dir.multiplyScalar(distance));

    app.cam = {
        t: 0,
        dur: 700,
        start: performance.now(),
        fromTarget: ctr.target.clone(),
        toTarget: center,
        fromPos: cam.position.clone(),
        toPos,
    };
}

function updateCamAnim() {
    if (!app.cam) return;
    const c = app.cam;
    const t = Math.min(1, (performance.now() - c.start) / c.dur);
    const e = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; // easeInOutQuad
    app.three.controls.target.lerpVectors(c.fromTarget, c.toTarget, e);
    app.three.camera.position.lerpVectors(c.fromPos, c.toPos, e);
    if (t >= 1) app.cam = null;
}

// ---------------------------------------------------------------------------
// Подсветка зон
// ---------------------------------------------------------------------------
function highlight(mesh) {
    const mat = mesh.material;
    mesh.userData._emissive = mat.emissive.getHex();
    mesh.userData._emInt = mat.emissiveIntensity;
    mat.emissive.set('#2E6BB0');
    mat.emissiveIntensity = 0.45;
    mat.opacity = Math.min(1, mesh.userData.baseOpacity + 0.15);
}

function unhighlight(mesh) {
    const mat = mesh.material;
    if (mesh.userData._emissive !== undefined) {
        mat.emissive.setHex(mesh.userData._emissive);
        mat.emissiveIntensity = mesh.userData._emInt;
    }
    mat.opacity = mesh.userData.baseOpacity * currentZoneFactor(mesh.userData.levelNumber);
}

// ---------------------------------------------------------------------------
// Фасад: авто-растворение по дистанции камеры
// ---------------------------------------------------------------------------
function updateFacade() {
    if (!app.building) return;
    // Фасад всегда полностью непрозрачен (без растворения при приближении).
    setFacadeOpacity(app.building, 1);
}

// ---------------------------------------------------------------------------
// Переключатель уровней (подсветка, без разборки модели)
// ---------------------------------------------------------------------------
function renderLevelSwitcher(levels) {
    levelSwitcher.innerHTML = '';
    const sorted = [...levels].sort((a, b) => b.number - a.number);

    const allBtn = makeLevelButton('Все', '', null);
    allBtn.classList.add('level-btn--active');
    levelSwitcher.appendChild(allBtn);

    for (const level of sorted) {
        const label = level.number < 0 ? '−1' : String(level.number);
        levelSwitcher.appendChild(makeLevelButton(label, shortLevelName(level.name), level));
    }
}

function makeLevelButton(label, sub, level) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'level-btn';
    btn.innerHTML = sub ? `${label}<small>${sub}</small>` : label;
    btn.addEventListener('click', () => {
        levelSwitcher.querySelectorAll('.level-btn').forEach(b => b.classList.remove('level-btn--active'));
        btn.classList.add('level-btn--active');
        app.focusLevel = level ? level.number : null;
        applyLevelFocus();
    });
    return btn;
}

/** Множитель прозрачности зон уровня при текущей подсветке. */
function currentZoneFactor(levelNumber) {
    if (app.focusLevel == null) return 1;
    return levelNumber === app.focusLevel ? 1 : 0.12;
}

/** Применяет подсветку выбранного уровня (другие тускнеют). */
function applyLevelFocus() {
    if (!app.zones) return;
    for (const [num, group] of app.zones.levelGroups) {
        const factor = currentZoneFactor(num);
        group.children.forEach(mesh => {
            if (mesh.material && mesh.userData.baseOpacity !== undefined) {
                mesh.material.opacity = mesh.userData.baseOpacity * factor;
            }
        });
    }
}

function shortLevelName(name) {
    const parts = name.split('—');
    return (parts.length > 1 ? parts[1] : name).trim().slice(0, 10);
}

function hideLoader() {
    loader.classList.add('loader--hidden');
    setTimeout(() => { loader.style.display = 'none'; }, 400);
}

boot();
