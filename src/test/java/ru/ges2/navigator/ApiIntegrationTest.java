package ru.ges2.navigator;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.client.TestRestTemplate;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import ru.ges2.navigator.dto.LevelDto;
import ru.ges2.navigator.dto.RouteRequest;
import ru.ges2.navigator.dto.RouteResponse;
import ru.ges2.navigator.dto.ZoneDto;

/**
 * Интеграционные тесты REST API.
 */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class ApiIntegrationTest {

    @Autowired
    private TestRestTemplate rest;

    @Test
    void levelsEndpointReturnsAllLevels() {
        ResponseEntity<LevelDto[]> response = rest.getForEntity("/api/levels", LevelDto[].class);
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody()).isNotNull();
        assertThat(response.getBody()).hasSize(4);
    }

    @Test
    void zonesEndpointReturnsZones() {
        ResponseEntity<ZoneDto[]> response = rest.getForEntity("/api/zones", ZoneDto[].class);
        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(response.getBody()).isNotNull();
        assertThat(response.getBody().length).isGreaterThanOrEqualTo(44);
    }

    @Test
    void routeFromSquareToCentralPlatformChangesLevel() {
        // От Площади (8, уровень 1) до Центральной платформы (27, уровень 2)
        RouteRequest req = new RouteRequest(8L, 27L, false);
        ResponseEntity<RouteResponse> response = rest.postForEntity("/api/route", req, RouteResponse.class);

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.OK);
        RouteResponse body = response.getBody();
        assertThat(body).isNotNull();
        assertThat(body.steps()).isNotEmpty();
        assertThat(body.steps().get(0).zoneId()).isEqualTo(8L);
        assertThat(body.steps().get(body.steps().size() - 1).zoneId()).isEqualTo(27L);
        assertThat(body.totalDistanceMeters()).isGreaterThan(0.0);
        // Маршрут должен сменить уровень с 1 на 2.
        boolean hasLevel2 = body.steps().stream().anyMatch(s -> s.levelNumber() == 2);
        assertThat(hasLevel2).isTrue();
    }
}
