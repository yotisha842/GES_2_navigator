package ru.ges2.navigator;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;

/**
 * Точка входа приложения «ГЭС-2 Навигатор».
 *
 * <p>Цифровая навигация по Дому культуры «ГЭС-2»: интерактивная 3D-карта здания,
 * поиск пространств и событий, построение маршрутов и сценарии визита.</p>
 */
@SpringBootApplication
public class Ges2NavigatorApplication {

    /**
     * Запускает Spring Boot приложение.
     *
     * @param args аргументы командной строки
     */
    public static void main(String[] args) {
        SpringApplication.run(Ges2NavigatorApplication.class, args);
    }
}
