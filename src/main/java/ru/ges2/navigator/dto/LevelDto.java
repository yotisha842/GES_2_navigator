package ru.ges2.navigator.dto;

import java.util.List;

/**
 * DTO уровня здания.
 *
 * @param id              идентификатор
 * @param number          номер уровня (−1, 1, 2, 3)
 * @param name            название
 * @param elevationMeters высота по оси Y (метры)
 * @param heightMeters    высота этажа (метры)
 * @param color           цвет (hex)
 * @param description     описание
 * @param zones           зоны уровня (может быть {@code null} в списочном представлении)
 */
public record LevelDto(
        Long id,
        int number,
        String name,
        double elevationMeters,
        double heightMeters,
        String color,
        String description,
        List<ZoneDto> zones
) {
}
