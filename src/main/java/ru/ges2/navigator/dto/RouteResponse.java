package ru.ges2.navigator.dto;

import java.util.List;

/**
 * Ответ с построенным маршрутом.
 *
 * @param totalDistanceMeters суммарная длина маршрута (метры)
 * @param estimatedSeconds    ориентировочное время в пути (секунды)
 * @param steps               упорядоченные шаги маршрута
 */
public record RouteResponse(
        double totalDistanceMeters,
        int estimatedSeconds,
        List<RouteStep> steps
) {
}
