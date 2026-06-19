// ============================================================================
// api.js — обёртки над REST API «ГЭС-2 Навигатор».
// ============================================================================

const BASE = '/api';

/**
 * Выполняет fetch и возвращает JSON, выбрасывая ошибку при неуспешном ответе.
 *
 * @param {string} url   адрес запроса
 * @param {object} [opts] опции fetch
 * @returns {Promise<any>}
 */
async function request(url, opts) {
    const response = await fetch(url, opts);
    if (!response.ok) {
        let detail = response.statusText;
        try {
            const body = await response.json();
            detail = body.detail || detail;
        } catch (_) { /* тело не JSON — игнорируем */ }
        throw new Error(`Ошибка ${response.status}: ${detail}`);
    }
    return response.json();
}

/** Все уровни. */
export function getLevels() {
    return request(`${BASE}/levels`);
}

/** Уровень с зонами. */
export function getLevel(id) {
    return request(`${BASE}/levels/${id}`);
}

/**
 * Зоны с необязательными фильтрами.
 *
 * @param {{type?: string, levelId?: number}} [filters]
 */
export function getZones(filters = {}) {
    const params = new URLSearchParams();
    if (filters.type) params.set('type', filters.type);
    if (filters.levelId != null) params.set('levelId', filters.levelId);
    const qs = params.toString();
    return request(`${BASE}/zones${qs ? '?' + qs : ''}`);
}

/** Одна зона. */
export function getZone(id) {
    return request(`${BASE}/zones/${id}`);
}

/**
 * События с необязательными фильтрами.
 *
 * @param {{date?: string, type?: string}} [filters]
 */
export function getEvents(filters = {}) {
    const params = new URLSearchParams();
    if (filters.date) params.set('date', filters.date);
    if (filters.type) params.set('type', filters.type);
    const qs = params.toString();
    return request(`${BASE}/events${qs ? '?' + qs : ''}`);
}

/** Ближайшие события. */
export function getUpcomingEvents() {
    return request(`${BASE}/events/upcoming`);
}

/** Одно событие. */
export function getEvent(id) {
    return request(`${BASE}/events/${id}`);
}

/**
 * Маршрут A → B.
 *
 * @param {number} fromZoneId
 * @param {number} toZoneId
 * @param {boolean} [accessibleOnly]
 */
export function postRoute(fromZoneId, toZoneId, accessibleOnly = false) {
    return request(`${BASE}/route`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fromZoneId, toZoneId, accessibleOnly }),
    });
}

/**
 * Маршрут через несколько точек.
 *
 * @param {number} fromZoneId
 * @param {number[]} targetZoneIds
 * @param {boolean} [optimize]
 * @param {boolean} [accessibleOnly]
 */
export function postRouteMulti(fromZoneId, targetZoneIds, optimize = true, accessibleOnly = false) {
    return request(`${BASE}/route/multi`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fromZoneId, targetZoneIds, optimize, accessibleOnly }),
    });
}

/** Глобальный поиск. */
export function search(q) {
    return request(`${BASE}/search?q=${encodeURIComponent(q)}`);
}
