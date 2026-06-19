package ru.ges2.navigator.dto;

import java.util.List;

/**
 * Результат глобального поиска по зонам и событиям.
 *
 * @param query  исходный поисковый запрос
 * @param zones  найденные зоны
 * @param events найденные события
 */
public record SearchResult(
        String query,
        List<ZoneDto> zones,
        List<EventDto> events
) {
}
