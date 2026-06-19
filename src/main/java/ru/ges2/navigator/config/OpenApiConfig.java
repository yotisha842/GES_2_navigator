package ru.ges2.navigator.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.info.License;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * Конфигурация документации OpenAPI (Swagger UI).
 */
@Configuration
public class OpenApiConfig {

    /**
     * Метаданные API для Swagger UI.
     *
     * @return описание OpenAPI
     */
    @Bean
    public OpenAPI ges2OpenApi() {
        return new OpenAPI().info(new Info()
                .title("ГЭС-2 Навигатор — API")
                .description("REST API цифровой навигации по Дому культуры «ГЭС-2»: "
                        + "уровни, пространства, события, маршруты и поиск.")
                .version("0.1.0")
                .license(new License().name("Prototype")));
    }
}
