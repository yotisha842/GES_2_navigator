package ru.ges2.navigator.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import ru.ges2.navigator.model.Level;

/**
 * Репозиторий уровней здания.
 */
public interface LevelRepository extends JpaRepository<Level, Long> {

    /**
     * Уровни, отсортированные по номеру (от нижнего к верхнему).
     *
     * @return список уровней
     */
    List<Level> findAllByOrderByNumberAsc();
}
