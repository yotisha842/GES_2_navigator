package ru.ges2.navigator.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Пространство (зона) на уровне здания.
 *
 * <p>ГЭС-2 — линейное прямоугольное здание, поэтому зона описывается прямоугольным
 * блоком в декартовых координатах: центр ({@code x}, {@code z}) и размеры
 * ({@code width} вдоль оси X, {@code depth} вдоль оси Z), в метрах.</p>
 */
@Entity
@Table(name = "zones")
@Getter
@Setter
@NoArgsConstructor
public class Zone {

    /** Первичный ключ. */
    @Id
    private Long id;

    /** Название пространства, например «Проспект». */
    @Column(nullable = false)
    private String name;

    /** Тип пространства. */
    @Enumerated(EnumType.STRING)
    @Column(name = "zone_type", nullable = false)
    private ZoneType type;

    /** Уровень, на котором расположена зона. */
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "level_id", nullable = false)
    private Level level;

    /** Центр зоны вдоль длинной оси здания (метры). */
    @Column(nullable = false)
    private double x;

    /** Центр зоны вдоль поперечной оси (метры). */
    @Column(nullable = false)
    private double z;

    /** Размер вдоль оси X (метры). */
    @Column(nullable = false)
    private double width;

    /** Размер вдоль оси Z (метры). */
    @Column(nullable = false)
    private double depth;

    /** Поворот блока в градусах (0 для прямоугольных зон). */
    @Column(name = "rotation_deg")
    private double rotationDeg;

    /** Цвет зоны (hex). */
    @Column
    private String color;

    /** Описание для попапа в UI. */
    @Column(length = 2000)
    private String description;

    /** Ключ иконки в UI. */
    @Column(name = "icon_key")
    private String iconKey;

    /** Доступно ли пространство для маломобильных посетителей. */
    @Column(nullable = false)
    private boolean accessible;
}
