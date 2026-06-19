package ru.ges2.navigator.config;

import org.springframework.context.annotation.Configuration;
import org.springframework.lang.NonNull;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

/**
 * Конфигурация CORS для периода разработки.
 *
 * <p>Открывает доступ к REST API с локальных адресов (виджет, киоск, фронтенд
 * на отдельном порту).</p>
 */
@Configuration
public class CorsConfig implements WebMvcConfigurer {

    /**
     * Разрешает кросс-доменные запросы к {@code /api/**} с локальных источников.
     *
     * @param registry реестр CORS-правил
     */
    @Override
    public void addCorsMappings(@NonNull CorsRegistry registry) {
        registry.addMapping("/api/**")
                .allowedOriginPatterns("http://localhost:*", "http://127.0.0.1:*")
                .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
                .allowedHeaders("*");
    }
}
