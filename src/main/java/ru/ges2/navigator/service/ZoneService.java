package ru.ges2.navigator.service;

import java.util.List;
import org.springframework.stereotype.Service;
import ru.ges2.navigator.dto.ZoneDto;
import ru.ges2.navigator.exception.NotFoundException;
import ru.ges2.navigator.model.ZoneType;
import ru.ges2.navigator.repository.ZoneRepository;

/**
 * Сервис работы с пространствами (зонами).
 */
@Service
public class ZoneService {

    private final ZoneRepository zoneRepository;

    /**
     * @param zoneRepository репозиторий зон
     */
    public ZoneService(ZoneRepository zoneRepository) {
        this.zoneRepository = zoneRepository;
    }

    /**
     * Список зон с необязательными фильтрами по типу и уровню.
     *
     * @param type    тип зоны (может быть {@code null})
     * @param levelId идентификатор уровня (может быть {@code null})
     * @return список зон
     */
    public List<ZoneDto> find(ZoneType type, Long levelId) {
        List<ru.ges2.navigator.model.Zone> zones;
        if (type != null && levelId != null) {
            zones = zoneRepository.findByTypeAndLevelId(type, levelId);
        } else if (type != null) {
            zones = zoneRepository.findByType(type);
        } else if (levelId != null) {
            zones = zoneRepository.findByLevelId(levelId);
        } else {
            zones = zoneRepository.findAll();
        }
        return zones.stream().map(DtoMapper::toZoneDto).toList();
    }

    /**
     * Одна зона по идентификатору.
     *
     * @param id идентификатор зоны
     * @return DTO зоны
     * @throws NotFoundException если зона не найдена
     */
    public ZoneDto findById(Long id) {
        return zoneRepository.findById(id)
                .map(DtoMapper::toZoneDto)
                .orElseThrow(() -> new NotFoundException("Зона не найдена: " + id));
    }
}
