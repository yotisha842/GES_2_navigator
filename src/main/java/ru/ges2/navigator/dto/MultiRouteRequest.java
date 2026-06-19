package ru.ges2.navigator.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import java.util.List;

/**
 * Запрос на построение маршрута через несколько точек (план визита).
 *
 * @param fromZoneId     зона старта
 * @param targetZoneIds  список зон, которые нужно посетить
 * @param optimize       оптимизировать порядок обхода (greedy «ближайший сосед»)
 * @param accessibleOnly строить маршрут только через доступные зоны и лифты
 */
public record MultiRouteRequest(
        @NotNull Long fromZoneId,
        @NotEmpty List<Long> targetZoneIds,
        boolean optimize,
        boolean accessibleOnly
) {
}
