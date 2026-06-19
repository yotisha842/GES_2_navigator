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
import java.time.LocalDateTime;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

/**
 * Мероприятие ГЭС-2, проходящее в конкретной зоне.
 */
@Entity
@Table(name = "events")
@Getter
@Setter
@NoArgsConstructor
public class Event {

    /** Первичный ключ. */
    @Id
    private Long id;

    /** Название мероприятия. */
    @Column(nullable = false)
    private String title;

    /** Описание мероприятия. */
    @Column(length = 2000)
    private String description;

    /** Время начала. */
    @Column(name = "start_time", nullable = false)
    private LocalDateTime startTime;

    /** Время окончания. */
    @Column(name = "end_time")
    private LocalDateTime endTime;

    /** Зона проведения. */
    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "zone_id", nullable = false)
    private Zone zone;

    /** Тип мероприятия. */
    @Enumerated(EnumType.STRING)
    @Column(name = "event_type", nullable = false)
    private EventType type;

    /** URL афиши (опционально). */
    @Column(name = "poster_url")
    private String posterUrl;
}
