package ru.ges2.navigator.dto;

/**
 * Шаг маршрута — прохождение через одну зону.
 *
 * @param zoneId      идентификатор зоны
 * @param levelNumber номер уровня зоны
 * @param instruction текстовая инструкция для посетителя
 * @param geometry    геометрия зоны (для подсветки в 3D)
 */
public record RouteStep(
        Long zoneId,
        int levelNumber,
        String instruction,
        Geometry geometry
) {

    /**
     * Прямоугольная геометрия зоны.
     *
     * @param x     центр по оси X (метры)
     * @param z     центр по оси Z (метры)
     * @param width размер вдоль X (метры)
     * @param depth размер вдоль Z (метры)
     */
    public record Geometry(double x, double z, double width, double depth) {
    }
}
