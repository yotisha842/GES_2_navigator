package ru.ges2.navigator.dto;

import ru.ges2.navigator.model.ZoneType;

/**
 * DTO пространства (зоны).
 *
 * @param id          идентификатор
 * @param name        название
 * @param type        тип зоны
 * @param levelId     идентификатор уровня
 * @param levelNumber номер уровня
 * @param x           центр по оси X (метры)
 * @param z           центр по оси Z (метры)
 * @param width       размер вдоль X (метры)
 * @param depth       размер вдоль Z (метры)
 * @param rotationDeg поворот блока (градусы)
 * @param color       цвет (hex)
 * @param description описание
 * @param iconKey     ключ иконки
 * @param accessible  доступность для маломобильных посетителей
 */
public record ZoneDto(
        Long id,
        String name,
        ZoneType type,
        Long levelId,
        int levelNumber,
        double x,
        double z,
        double width,
        double depth,
        double rotationDeg,
        String color,
        String description,
        String iconKey,
        boolean accessible
) {
}
