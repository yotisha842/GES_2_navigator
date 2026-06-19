package ru.ges2.navigator.service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import org.springframework.stereotype.Service;
import ru.ges2.navigator.dto.EventDto;
import ru.ges2.navigator.exception.NotFoundException;
import ru.ges2.navigator.model.Event;
import ru.ges2.navigator.model.EventType;
import ru.ges2.navigator.repository.EventRepository;

/**
 * Сервис работы с мероприятиями.
 */
@Service
public class EventService {

    private final EventRepository eventRepository;

    /**
     * @param eventRepository репозиторий событий
     */
    public EventService(EventRepository eventRepository) {
        this.eventRepository = eventRepository;
    }

    /**
     * События с необязательными фильтрами по дате и типу.
     *
     * @param date конкретный день (может быть {@code null})
     * @param type тип события (может быть {@code null})
     * @return список событий
     */
    public List<EventDto> find(LocalDate date, EventType type) {
        List<Event> events;
        if (date != null) {
            LocalDateTime from = date.atStartOfDay();
            LocalDateTime to = date.atTime(LocalTime.MAX);
            events = eventRepository.findByStartTimeBetweenOrderByStartTimeAsc(from, to);
            if (type != null) {
                events = events.stream().filter(e -> e.getType() == type).toList();
            }
        } else if (type != null) {
            events = eventRepository.findByTypeOrderByStartTimeAsc(type);
        } else {
            events = eventRepository.findAll();
        }
        return events.stream().map(DtoMapper::toEventDto).toList();
    }

    /**
     * Ближайшие события (начинающиеся не раньше текущего момента).
     *
     * @return список событий, отсортированный по времени начала
     */
    public List<EventDto> findUpcoming() {
        return eventRepository.findByStartTimeAfterOrderByStartTimeAsc(LocalDateTime.now()).stream()
                .map(DtoMapper::toEventDto)
                .toList();
    }

    /**
     * Одно событие по идентификатору.
     *
     * @param id идентификатор события
     * @return DTO события
     * @throws NotFoundException если событие не найдено
     */
    public EventDto findById(Long id) {
        return eventRepository.findById(id)
                .map(DtoMapper::toEventDto)
                .orElseThrow(() -> new NotFoundException("Событие не найдено: " + id));
    }
}
