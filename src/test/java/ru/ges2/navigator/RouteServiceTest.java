package ru.ges2.navigator;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import ru.ges2.navigator.dto.MultiRouteRequest;
import ru.ges2.navigator.dto.RouteRequest;
import ru.ges2.navigator.dto.RouteResponse;
import ru.ges2.navigator.service.RouteService;

/**
 * Тесты построения маршрутов.
 */
@SpringBootTest
class RouteServiceTest {

    @Autowired
    private RouteService routeService;

    @Test
    void routeBetweenLevelsUsesVerticalConnection() {
        // От Галерей (1, уровень −1) до Верхней платформы (38, уровень 3)
        RouteResponse route = routeService.route(new RouteRequest(1L, 38L, false));
        assertThat(route.steps()).isNotEmpty();
        assertThat(route.steps().get(0).zoneId()).isEqualTo(1L);
        assertThat(route.steps().get(route.steps().size() - 1).zoneId()).isEqualTo(38L);
        // На пути должны встретиться все промежуточные уровни.
        List<Integer> levels = route.steps().stream().map(RouteStepLevel::of).toList();
        assertThat(levels).contains(-1, 1, 2, 3);
    }

    @Test
    void accessibleRouteAvoidsStairs() {
        // Доступный маршрут не должен проходить через лестницы (id 4,6,19,21,34,36,41,43).
        RouteResponse route = routeService.route(new RouteRequest(8L, 38L, true));
        List<Long> stairIds = List.of(4L, 6L, 19L, 21L, 34L, 36L, 41L, 43L);
        boolean usesStairs = route.steps().stream().anyMatch(s -> stairIds.contains(s.zoneId()));
        assertThat(usesStairs).isFalse();
    }

    @Test
    void multiRouteVisitsAllTargets() {
        MultiRouteRequest req = new MultiRouteRequest(8L, List.of(27L, 11L, 1L), true, false);
        RouteResponse route = routeService.routeMulti(req);
        List<Long> visited = route.steps().stream().map(s -> s.zoneId()).toList();
        assertThat(visited).contains(27L, 11L, 1L);
        assertThat(route.steps().get(0).zoneId()).isEqualTo(8L);
    }

    /** Вспомогательный извлекатель номера уровня из шага. */
    private static final class RouteStepLevel {
        static int of(ru.ges2.navigator.dto.RouteStep step) {
            return step.levelNumber();
        }
    }
}
