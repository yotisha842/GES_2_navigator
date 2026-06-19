package ru.ges2.navigator.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Уровень (этаж) здания ГЭС-2: −1, 1, 2, 3.
 *
 * <p>Задаёт высоту по оси Y для 3D-сцены и используется как контейнер зон.</p>
 */
@Entity
@Table(name = "levels")
@Getter
@Setter
@NoArgsConstructor
public class Level {

    /** Первичный ключ. */
    @Id
    private Long id;

    /** Номер уровня: −1, 1, 2, 3. */
    @Column(name = "level_number", nullable = false)
    private int number;

    /** Человекочитаемое название, например «1 — Проспект». */
    @Column(nullable = false)
    private String name;

    /** Высота уровня по оси Y (метры) для 3D-рендера. */
    @Column(name = "elevation_meters", nullable = false)
    private double elevationMeters;

    /** Высота этажа (метры). */
    @Column(name = "height_meters", nullable = false)
    private double heightMeters;

    /** Цвет уровня (hex) для рендера. */
    @Column
    private String color;

    /** Краткое описание уровня. */
    @Column(length = 1000)
    private String description;
}
