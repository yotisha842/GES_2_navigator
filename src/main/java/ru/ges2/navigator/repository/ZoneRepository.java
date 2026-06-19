package ru.ges2.navigator.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import ru.ges2.navigator.model.Zone;
import ru.ges2.navigator.model.ZoneType;

/**
 * Репозиторий пространств (зон).
 */
public interface ZoneRepository extends JpaRepository<Zone, Long> {

    /**
     * Зоны заданного типа.
     *
     * @param type тип зоны
     * @return список зон
     */
    List<Zone> findByType(ZoneType type);

    /**
     * Зоны на заданном уровне.
     *
     * @param levelId идентификатор уровня
     * @return список зон
     */
    List<Zone> findByLevelId(Long levelId);

    /**
     * Зоны заданного типа на заданном уровне.
     *
     * @param type    тип зоны
     * @param levelId идентификатор уровня
     * @return список зон
     */
    List<Zone> findByTypeAndLevelId(ZoneType type, Long levelId);

    /**
     * Поиск зон по части названия (без учёта регистра).
     *
     * @param query подстрока названия
     * @return список зон
     */
    List<Zone> findByNameContainingIgnoreCase(String query);
}
