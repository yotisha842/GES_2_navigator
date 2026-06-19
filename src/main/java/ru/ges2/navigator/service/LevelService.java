package ru.ges2.navigator.service;

import java.util.List;
import org.springframework.stereotype.Service;
import ru.ges2.navigator.dto.LevelDto;
import ru.ges2.navigator.dto.ZoneDto;
import ru.ges2.navigator.exception.NotFoundException;
import ru.ges2.navigator.repository.LevelRepository;
import ru.ges2.navigator.repository.ZoneRepository;

/**
 * Сервис работы с уровнями здания.
 */
@Service
public class LevelService {

    private final LevelRepository levelRepository;
    private final ZoneRepository zoneRepository;

    /**
     * @param levelRepository репозиторий уровней
     * @param zoneRepository  репозиторий зон
     */
    public LevelService(LevelRepository levelRepository, ZoneRepository zoneRepository) {
        this.levelRepository = levelRepository;
        this.zoneRepository = zoneRepository;
    }

    /**
     * Все уровни (по возрастанию номера), без вложенных зон.
     *
     * @return список уровней
     */
    public List<LevelDto> findAll() {
        return levelRepository.findAllByOrderByNumberAsc().stream()
                .map(level -> DtoMapper.toLevelDto(level, null))
                .toList();
    }

    /**
     * Уровень с его зонами.
     *
     * @param id идентификатор уровня
     * @return DTO уровня с зонами
     * @throws NotFoundException если уровень не найден
     */
    public LevelDto findByIdWithZones(Long id) {
        var level = levelRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Уровень не найден: " + id));
        List<ZoneDto> zones = zoneRepository.findByLevelId(id).stream()
                .map(DtoMapper::toZoneDto)
                .toList();
        return DtoMapper.toLevelDto(level, zones);
    }
}
