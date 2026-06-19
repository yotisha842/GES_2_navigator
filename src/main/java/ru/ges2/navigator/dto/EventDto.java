package ru.ges2.navigator.dto;

import java.time.LocalDateTime;
import ru.ges2.navigator.model.EventType;

/**
 * DTO мероприятия.
 *
 * @param id          идентификатор
 * @param title       название
 * @param description описание
 * @param startTime   время начала
 * @param endTime     время окончания
 * @param zoneId      идентификатор зоны проведения
 * @param zoneName    название зоны проведения
 * @param type        тип мероприятия
 * @param posterUrl   URL афиши
 */
public record EventDto(
        Long id,
        String title,
        String description,
        LocalDateTime startTime,
        LocalDateTime endTime,
        Long zoneId,
        String zoneName,
        EventType type,
        String posterUrl
) {
}
