package ru.ges2.navigator.dto;

import jakarta.validation.constraints.NotNull;

/**
 * Запрос на построение маршрута между двумя зонами.
 *
 * @param fromZoneId     зона старта
 * @param toZoneId       зона назначения
 * @param accessibleOnly строить маршрут только через доступные зоны и лифты
 */
public record RouteRequest(
        @NotNull Long fromZoneId,
        @NotNull Long toZoneId,
        boolean accessibleOnly
) {
}
