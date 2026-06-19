package ru.ges2.navigator.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import ru.ges2.navigator.dto.MultiRouteRequest;
import ru.ges2.navigator.dto.RouteRequest;
import ru.ges2.navigator.dto.RouteResponse;
import ru.ges2.navigator.service.RouteService;

/**
 * REST-контроллер построения маршрутов.
 */
@RestController
@RequestMapping("/api/route")
@Tag(name = "Маршруты", description = "Построение маршрутов по зданию")
public class RouteController {

    private final RouteService routeService;

    /**
     * @param routeService сервис маршрутов
     */
    public RouteController(RouteService routeService) {
        this.routeService = routeService;
    }

    /**
     * Маршрут от зоны A до зоны B.
     *
     * @param request параметры маршрута
     * @return маршрут
     */
    @PostMapping
    @Operation(summary = "Маршрут A → B")
    public RouteResponse route(@Valid @RequestBody RouteRequest request) {
        return routeService.route(request);
    }

    /**
     * Маршрут через несколько точек (план визита).
     *
     * @param request параметры маршрута
     * @return маршрут
     */
    @PostMapping("/multi")
    @Operation(summary = "Маршрут через несколько точек")
    public RouteResponse routeMulti(@Valid @RequestBody MultiRouteRequest request) {
        return routeService.routeMulti(request);
    }
}
