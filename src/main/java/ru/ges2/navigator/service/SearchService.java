package ru.ges2.navigator.service;

import java.util.List;
import org.springframework.stereotype.Service;
import ru.ges2.navigator.dto.EventDto;
import ru.ges2.navigator.dto.SearchResult;
import ru.ges2.navigator.dto.ZoneDto;
import ru.ges2.navigator.repository.EventRepository;
import ru.ges2.navigator.repository.ZoneRepository;

/**
 * Сервис глобального поиска по зонам и событиям.
 */
@Service
public class SearchService {

    private final ZoneRepository zoneRepository;
    private final EventRepository eventRepository;

    /**
     * @param zoneRepository  репозиторий зон
     * @param eventRepository репозиторий событий
     */
    public SearchService(ZoneRepository zoneRepository, EventRepository eventRepository) {
        this.zoneRepository = zoneRepository;
        this.eventRepository = eventRepository;
    }

    /**
     * Ищет зоны и события, в названии которых встречается запрос.
     *
     * @param query поисковая строка
     * @return результат поиска (зоны и события)
     */
    public SearchResult search(String query) {
        String q = query == null ? "" : query.trim();
        if (q.isEmpty()) {
            return new SearchResult(q, List.of(), List.of());
        }
        List<ZoneDto> zones = zoneRepository.findByNameContainingIgnoreCase(q).stream()
                .map(DtoMapper::toZoneDto)
                .toList();
        List<EventDto> events = eventRepository.findByTitleContainingIgnoreCase(q).stream()
                .map(DtoMapper::toEventDto)
                .toList();
        return new SearchResult(q, zones, events);
    }
}
