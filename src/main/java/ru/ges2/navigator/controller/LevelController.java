package ru.ges2.navigator.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ru.ges2.navigator.dto.LevelDto;
import ru.ges2.navigator.service.LevelService;

/**
 * REST-контроллер уровней здания.
 */
@RestController
@RequestMapping("/api/levels")
@Tag(name = "Уровни", description = "Уровни (этажи) здания ГЭС-2")
public class LevelController {

    private final LevelService levelService;

    /**
     * @param levelService сервис уровней
     */
    public LevelController(LevelService levelService) {
        this.levelService = levelService;
    }

    /**
     * Все уровни.
     *
     * @return список уровней
     */
    @GetMapping
    @Operation(summary = "Все уровни")
    public List<LevelDto> all() {
        return levelService.findAll();
    }

    /**
     * Уровень с зонами.
     *
     * @param id идентификатор уровня
     * @return уровень и его зоны
     */
    @GetMapping("/{id}")
    @Operation(summary = "Уровень с зонами")
    public LevelDto byId(@PathVariable Long id) {
        return levelService.findByIdWithZones(id);
    }
}
