package ru.ges2.navigator.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import java.time.LocalDate;
import java.util.List;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import ru.ges2.navigator.dto.EventDto;
import ru.ges2.navigator.model.EventType;
import ru.ges2.navigator.service.EventService;

/**
 * REST-контроллер мероприятий.
 */
@RestController
@RequestMapping("/api/events")
@Tag(name = "Мероприятия", description = "События и программа ГЭС-2")
public class EventController {

    private final EventService eventService;

    /**
     * @param eventService сервис событий
     */
    public EventController(EventService eventService) {
        this.eventService = eventService;
    }

    /**
     * Список событий с фильтрами по дате и типу.
     *
     * @param date дата (опц., формат yyyy-MM-dd)
     * @param type тип события (опц.)
     * @return список событий
     */
    @GetMapping
    @Operation(summary = "Список событий (фильтры date, type)")
    public List<EventDto> all(@RequestParam(required = false)
                              @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date,
                              @RequestParam(required = false) EventType type) {
        return eventService.find(date, type);
    }

    /**
     * Ближайшие события.
     *
     * @return список событий
     */
    @GetMapping("/upcoming")
    @Operation(summary = "Ближайшие события")
    public List<EventDto> upcoming() {
        return eventService.findUpcoming();
    }

    /**
     * Одно событие.
     *
     * @param id идентификатор события
     * @return событие
     */
    @GetMapping("/{id}")
    @Operation(summary = "Одно событие")
    public EventDto byId(@PathVariable Long id) {
        return eventService.findById(id);
    }
}
