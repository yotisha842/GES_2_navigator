package ru.ges2.navigator.repository;

import java.time.LocalDateTime;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import ru.ges2.navigator.model.Event;
import ru.ges2.navigator.model.EventType;

/**
 * Репозиторий мероприятий.
 */
public interface EventRepository extends JpaRepository<Event, Long> {

    /**
     * События в заданном временном диапазоне (по времени начала).
     *
     * @param from начало диапазона
     * @param to   конец диапазона
     * @return список событий
     */
    List<Event> findByStartTimeBetweenOrderByStartTimeAsc(LocalDateTime from, LocalDateTime to);

    /**
     * События заданного типа.
     *
     * @param type тип события
     * @return список событий
     */
    List<Event> findByTypeOrderByStartTimeAsc(EventType type);

    /**
     * Ближайшие события (начинающиеся не раньше указанного момента).
     *
     * @param moment момент отсчёта
     * @return список событий, отсортированный по времени начала
     */
    List<Event> findByStartTimeAfterOrderByStartTimeAsc(LocalDateTime moment);

    /**
     * Поиск событий по части названия (без учёта регистра).
     *
     * @param query подстрока названия
     * @return список событий
     */
    List<Event> findByTitleContainingIgnoreCase(String query);
}
