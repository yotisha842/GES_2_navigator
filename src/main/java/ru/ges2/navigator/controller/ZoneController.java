package ru.ges2.navigator.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import ru.ges2.navigator.dto.ZoneDto;
import ru.ges2.navigator.model.ZoneType;
import ru.ges2.navigator.service.ZoneService;

/**
 * REST-контроллер пространств (зон).
 */
@RestController
@RequestMapping("/api/zones")
@Tag(name = "Пространства", description = "Пространства (зоны) ГЭС-2")
public class ZoneController {

    private final ZoneService zoneService;

    /**
     * @param zoneService сервис зон
     */
    public ZoneController(ZoneService zoneService) {
        this.zoneService = zoneService;
    }

    /**
     * Список зон с фильтрами по типу и уровню.
     *
     * @param type    тип зоны (опц.)
     * @param levelId идентификатор уровня (опц.)
     * @return список зон
     */
    @GetMapping
    @Operation(summary = "Список зон (фильтры type, levelId)")
    public List<ZoneDto> all(@RequestParam(required = false) ZoneType type,
                             @RequestParam(required = false) Long levelId) {
        return zoneService.find(type, levelId);
    }

    /**
     * Одна зона.
     *
     * @param id идентификатор зоны
     * @return зона
     */
    @GetMapping("/{id}")
    @Operation(summary = "Одна зона")
    public ZoneDto byId(@PathVariable Long id) {
        return zoneService.findById(id);
    }
}
