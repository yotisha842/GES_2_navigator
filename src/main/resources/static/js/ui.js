// ============================================================================
// ui.js — правая панель: попап пространства и список шагов маршрута.
// ============================================================================

const panel = document.getElementById('info-panel');
const content = document.getElementById('info-content');

/** Человекочитаемые названия типов зон. */
const TYPE_LABELS = {
    AVENUE: 'Проспект', SQUARE: 'Площадь', GALLERY: 'Галерея', HALL: 'Зал',
    CINEMA: 'Кинотеатр', PLATFORM: 'Платформа', LIBRARY: 'Библиотека',
    CLASSROOM: 'Класс', ATELIER: 'Ателье', SHOP: 'Магазин', CAFE: 'Кафе',
    RESTAURANT: 'Ресторан', PARKING: 'Парковка', PUMP: 'Насосная',
    RESIDENCY: 'Резиденции', VAULTS: 'Своды', GROVE: 'Роща', STEPS: 'Ступени',
    ENTRANCE: 'Вход', WARDROBE: 'Гардероб', RESTROOM: 'Туалеты', INFO: 'Инфостойка',
    STAIRS: 'Лестница', ELEVATOR: 'Лифт',
};

/** Показать панель. */
function open() {
    panel.classList.remove('info-panel--hidden');
}

/** Скрыть панель. */
export function closePanel() {
    panel.classList.add('info-panel--hidden');
}

/**
 * Попап пространства с кнопками навигации.
 *
 * @param {object} zone        userData зоны (zoneId, name, type, description, levelNumber, accessible)
 * @param {object} handlers    { isStart, onSetStart, onRouteTo }
 */
export function showZonePopup(zone, handlers) {
    const typeLabel = TYPE_LABELS[zone.type] || zone.type;
    const levelLabel = zone.levelNumber < 0 ? '−1' : String(zone.levelNumber);
    const access = zone.accessible
        ? '<span class="badge badge--ok">Доступная среда</span>'
        : '<span class="badge badge--no">Без доступной среды</span>';

    content.innerHTML = `
        <div class="card">
            <div class="card__kicker">${typeLabel} · уровень ${levelLabel}</div>
            <h2 class="card__title">${escapeHtml(zone.name)}</h2>
            <p class="card__text">${escapeHtml(zone.description || '')}</p>
            <div class="card__badges">${access}</div>
            <div class="card__actions">
                <button class="btn btn--primary" id="btn-route-to">Маршрут сюда</button>
                <button class="btn btn--ghost" id="btn-set-start">
                    ${handlers.isStart ? 'Это точка старта' : 'Старт отсюда'}
                </button>
            </div>
            <p class="card__hint" id="route-hint"></p>
        </div>
    `;
    open();

    const btnRoute = content.querySelector('#btn-route-to');
    const btnStart = content.querySelector('#btn-set-start');
    btnRoute.addEventListener('click', () => handlers.onRouteTo(zone.zoneId));
    btnStart.disabled = !!handlers.isStart;
    if (!handlers.isStart) {
        btnStart.addEventListener('click', () => handlers.onSetStart(zone.zoneId));
    }
}

/**
 * Показать построенный маршрут (шаги).
 *
 * @param {object} route   ответ /api/route (totalDistanceMeters, estimatedSeconds, steps)
 * @param {object} meta    { fromName, toName, accessibleOnly }
 */
export function showRouteSteps(route, meta) {
    const minutes = Math.max(1, Math.round(route.estimatedSeconds / 60));
    const stepsHtml = route.steps.map((s, i) => {
        const lvl = s.levelNumber < 0 ? '−1' : String(s.levelNumber);
        const cls = i === 0 ? 'step step--start'
            : i === route.steps.length - 1 ? 'step step--end' : 'step';
        return `
            <li class="${cls}">
                <span class="step__lvl">${lvl}</span>
                <span class="step__text">${escapeHtml(s.instruction)}</span>
            </li>`;
    }).join('');

    content.innerHTML = `
        <div class="card">
            <div class="card__kicker">Маршрут${meta.accessibleOnly ? ' · доступная среда' : ''}</div>
            <h2 class="card__title">${escapeHtml(meta.fromName)} → ${escapeHtml(meta.toName)}</h2>
            <div class="route-summary">
                <span>≈ ${route.totalDistanceMeters} м</span>
                <span>≈ ${minutes} мин</span>
                <span>${route.steps.length} шагов</span>
            </div>
            <ol class="steps">${stepsHtml}</ol>
        </div>
    `;
    open();
}

/** Названия типов событий. */
const EVENT_LABELS = {
    EXHIBITION: 'Выставка', PERFORMANCE: 'Перформанс', CONCERT: 'Концерт',
    FILM: 'Кино', LECTURE: 'Лекция', WORKSHOP: 'Мастер-класс',
    TOUR: 'Экскурсия', KIDS: 'Детям', OTHER: 'Событие',
};

const MONTHS = ['янв', 'фев', 'мар', 'апр', 'мая', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];

/** Формат времени события «19 июн, 19:00». */
function formatTime(iso) {
    if (!iso) return '';
    const d = new Date(iso);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    return `${d.getDate()} ${MONTHS[d.getMonth()]}, ${hh}:${mm}`;
}

/**
 * Панель афиши / программы со списком событий и планом визита.
 *
 * @param {Array} events    события (EventDto)
 * @param {object} handlers { title, planIds:Set, onRouteToZone, onTogglePlan, onBuildPlan }
 */
export function showEvents(events, handlers) {
    const planSize = handlers.planIds ? handlers.planIds.size : 0;
    const list = events.length
        ? events.map(e => {
            const inPlan = handlers.planIds && handlers.planIds.has(e.zoneId);
            return `
            <li class="event">
                <div class="event__time">${formatTime(e.startTime)}</div>
                <div class="event__body">
                    <span class="badge badge--type">${EVENT_LABELS[e.type] || e.type}</span>
                    <h3 class="event__title">${escapeHtml(e.title)}</h3>
                    <div class="event__zone">${escapeHtml(e.zoneName)}</div>
                    <div class="event__actions">
                        <button class="btn btn--sm btn--primary" data-route="${e.zoneId}">Маршрут</button>
                        <button class="btn btn--sm btn--ghost" data-plan="${e.zoneId}">
                            ${inPlan ? '✓ в плане' : '+ в план'}
                        </button>
                    </div>
                </div>
            </li>`;
        }).join('')
        : '<li class="event event--empty">Ближайших событий нет</li>';

    content.innerHTML = `
        <div class="card">
            <div class="card__kicker">Программа</div>
            <h2 class="card__title">${escapeHtml(handlers.title || 'Афиша')}</h2>
            <button class="btn btn--plan" id="btn-build-plan" ${planSize ? '' : 'disabled'}>
                Построить план визита${planSize ? ` (${planSize})` : ''}
            </button>
            <ul class="events">${list}</ul>
        </div>
    `;
    open();

    content.querySelectorAll('[data-route]').forEach(b =>
        b.addEventListener('click', () => handlers.onRouteToZone(Number(b.dataset.route))));
    content.querySelectorAll('[data-plan]').forEach(b =>
        b.addEventListener('click', () => handlers.onTogglePlan(Number(b.dataset.plan))));
    const buildBtn = content.querySelector('#btn-build-plan');
    if (buildBtn && planSize) buildBtn.addEventListener('click', () => handlers.onBuildPlan());
}

/** Быстрые сценарии для ассистента (название = ключ обработчика). */
const AI_SCENARIOS = ['Я впервые', 'На мероприятие', 'С детьми', 'Доступная среда'];

/**
 * Панель ИИ-ассистента: быстрые сценарии + свободный вопрос.
 *
 * @param {object} handlers { onScenario(name), onAsk(text) }
 */
export function showAssistant(handlers) {
    const chips = AI_SCENARIOS.map(s =>
        `<button class="ai-chip" data-scenario="${escapeHtml(s)}">${escapeHtml(s)}</button>`
    ).join('');

    content.innerHTML = `
        <div class="card">
            <div class="card__kicker">ИИ-ассистент</div>
            <h2 class="card__title">Чем помочь?</h2>
            <p class="card__text">Подскажу, что посмотреть и как добраться. Выберите сценарий или
            спросите про пространство либо событие — построю маршрут.</p>
            <div class="ai-chips">${chips}</div>
            <div class="ai-ask">
                <input id="ai-q" class="search__input" type="text"
                       placeholder="Например: где Ателье?" autocomplete="off">
                <button class="btn btn--primary" id="ai-send">Спросить</button>
            </div>
            <p class="card__hint">Прототип: подключение языковой модели — следующий шаг.</p>
        </div>
    `;
    open();

    content.querySelectorAll('[data-scenario]').forEach(b =>
        b.addEventListener('click', () => handlers.onScenario(b.dataset.scenario)));

    const input = content.querySelector('#ai-q');
    const send = content.querySelector('#ai-send');
    const ask = () => { const v = input.value.trim(); if (v) handlers.onAsk(v); };
    send.addEventListener('click', ask);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') ask(); });
    input.focus();
}

/**
 * Результаты глобального поиска (зоны + события).
 *
 * @param {object} result   { query, zones, events }
 * @param {object} handlers { onRouteToZone, onFocusZone }
 */
export function showSearchResults(result, handlers) {
    const zones = result.zones.map(z => `
        <li class="event">
            <div class="event__body">
                <h3 class="event__title">${escapeHtml(z.name)}</h3>
                <div class="event__zone">Уровень ${z.levelNumber < 0 ? '−1' : z.levelNumber}</div>
                <div class="event__actions">
                    <button class="btn btn--sm btn--primary" data-route="${z.id}">Маршрут сюда</button>
                    <button class="btn btn--sm btn--ghost" data-focus="${z.id}">Показать</button>
                </div>
            </div>
        </li>`).join('');
    const events = result.events.map(e => `
        <li class="event">
            <div class="event__time">${formatTime(e.startTime)}</div>
            <div class="event__body">
                <span class="badge badge--type">${EVENT_LABELS[e.type] || e.type}</span>
                <h3 class="event__title">${escapeHtml(e.title)}</h3>
                <div class="event__zone">${escapeHtml(e.zoneName)}</div>
                <div class="event__actions">
                    <button class="btn btn--sm btn--primary" data-route="${e.zoneId}">Маршрут</button>
                </div>
            </div>
        </li>`).join('');

    const empty = !result.zones.length && !result.events.length;
    content.innerHTML = `
        <div class="card">
            <div class="card__kicker">Поиск</div>
            <h2 class="card__title">«${escapeHtml(result.query)}»</h2>
            ${empty ? '<p class="card__text">Ничего не найдено</p>' : ''}
            ${result.zones.length ? `<div class="search-group">Пространства</div><ul class="events">${zones}</ul>` : ''}
            ${result.events.length ? `<div class="search-group">События</div><ul class="events">${events}</ul>` : ''}
        </div>
    `;
    open();

    content.querySelectorAll('[data-route]').forEach(b =>
        b.addEventListener('click', () => handlers.onRouteToZone(Number(b.dataset.route))));
    content.querySelectorAll('[data-focus]').forEach(b =>
        b.addEventListener('click', () => handlers.onFocusZone(Number(b.dataset.focus))));
}

/** Простое экранирование HTML. */
function escapeHtml(str) {
    return String(str)
        .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}
