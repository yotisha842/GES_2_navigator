package ru.ges2.navigator.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import ru.ges2.navigator.dto.SearchResult;
import ru.ges2.navigator.service.SearchService;

/**
 * REST-контроллер глобального поиска.
 */
@RestController
@RequestMapping("/api/search")
@Tag(name = "Поиск", description = "Глобальный поиск по зонам и событиям")
public class SearchController {

    private final SearchService searchService;

    /**
     * @param searchService сервис поиска
     */
    public SearchController(SearchService searchService) {
        this.searchService = searchService;
    }

    /**
     * Поиск по зонам и событиям.
     *
     * @param q поисковая строка
     * @return результат поиска
     */
    @GetMapping
    @Operation(summary = "Поиск по зонам и событиям")
    public SearchResult search(@RequestParam String q) {
        return searchService.search(q);
    }
}
