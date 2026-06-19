package ru.ges2.navigator.service;

import java.util.List;
import ru.ges2.navigator.dto.EventDto;
import ru.ges2.navigator.dto.LevelDto;
import ru.ges2.navigator.dto.ZoneDto;
import ru.ges2.navigator.model.Event;
import ru.ges2.navigator.model.Level;
import ru.ges2.navigator.model.Zone;

/**
 * Преобразование JPA-сущностей в DTO.
 *
 * <p>Контроллеры никогда не отдают сущности напрямую — только DTO.</p>
 */
final class DtoMapper {

    private DtoMapper() {
    }

    /**
     * Преобразует зону в DTO.
     *
     * @param zone сущность зоны
     * @return DTO зоны
     */
    static ZoneDto toZoneDto(Zone zone) {
        return new ZoneDto(
                zone.getId(),
                zone.getName(),
                zone.getType(),
                zone.getLevel().getId(),
                zone.getLevel().getNumber(),
                zone.getX(),
                zone.getZ(),
                zone.getWidth(),
                zone.getDepth(),
                zone.getRotationDeg(),
                zone.getColor(),
                zone.getDescription(),
                zone.getIconKey(),
                zone.isAccessible()
        );
    }

    /**
     * Преобразует событие в DTO.
     *
     * @param event сущность события
     * @return DTO события
     */
    static EventDto toEventDto(Event event) {
        return new EventDto(
                event.getId(),
                event.getTitle(),
                event.getDescription(),
                event.getStartTime(),
                event.getEndTime(),
                event.getZone().getId(),
                event.getZone().getName(),
                event.getType(),
                event.getPosterUrl()
        );
    }

    /**
     * Преобразует уровень в DTO.
     *
     * @param level сущность уровня
     * @param zones зоны уровня (или {@code null}, если не нужны)
     * @return DTO уровня
     */
    static LevelDto toLevelDto(Level level, List<ZoneDto> zones) {
        return new LevelDto(
                level.getId(),
                level.getNumber(),
                level.getName(),
                level.getElevationMeters(),
                level.getHeightMeters(),
                level.getColor(),
                level.getDescription(),
                zones
        );
    }
}
