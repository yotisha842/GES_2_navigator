package ru.ges2.navigator.service;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.PriorityQueue;
import java.util.Set;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import ru.ges2.navigator.dto.MultiRouteRequest;
import ru.ges2.navigator.dto.RouteRequest;
import ru.ges2.navigator.dto.RouteResponse;
import ru.ges2.navigator.dto.RouteStep;
import ru.ges2.navigator.exception.NotFoundException;
import ru.ges2.navigator.model.Zone;
import ru.ges2.navigator.model.ZoneType;
import ru.ges2.navigator.repository.ZoneRepository;

/**
 * Построение маршрутов по зданию.
 *
 * <p>Граф строится в памяти по прямоугольной геометрии зон:</p>
 * <ul>
 *   <li>вершина — зона;</li>
 *   <li>рёбра внутри уровня: зоны, чьи прямоугольники пересекаются или находятся
 *       рядом (зазор не больше порога); плюс каждая зона связана с ближайшим соседом
 *       того же уровня — это гарантирует отсутствие изолированных зон;</li>
 *   <li>рёбра между уровнями: зоны {@link ZoneType#STAIRS}/{@link ZoneType#ELEVATOR}
 *       соседних уровней;</li>
 *   <li>вес ребра — приблизительное расстояние между центрами зон (с учётом перепада
 *       высоты для вертикальных связей).</li>
 * </ul>
 *
 * <p>Поиск кратчайшего пути — алгоритм Дейкстры. При {@code accessibleOnly=true}
 * из графа исключаются недоступные зоны (лестницы помечены как недоступные, поэтому
 * остаются только лифты).</p>
 */
@Service
public class RouteService {

    /** Порог соседства зон на одном уровне (метры). */
    private static final double HORIZONTAL_GAP_THRESHOLD = 10.0;

    /** Множитель «стоимости» вертикального перемещения по высоте. */
    private static final double VERTICAL_FACTOR = 1.4;

    /** Скорость пешехода в здании (метры в секунду). */
    private static final double WALK_SPEED = 1.2;

    private final ZoneRepository zoneRepository;

    /** Все зоны по идентификатору. */
    private final Map<Long, Zone> zonesById = new HashMap<>();

    /** Список смежности: зона → рёбра. */
    private final Map<Long, List<Edge>> adjacency = new HashMap<>();

    /**
     * @param zoneRepository репозиторий зон
     */
    public RouteService(ZoneRepository zoneRepository) {
        this.zoneRepository = zoneRepository;
    }

    /** Ребро графа: целевая зона и вес. */
    private record Edge(Long to, double weight) {
    }

    /**
     * Строит граф после полного старта приложения (когда {@code data.sql} уже загружен).
     */
    @EventListener(ApplicationReadyEvent.class)
    public synchronized void buildGraph() {
        zonesById.clear();
        adjacency.clear();

        List<Zone> zones = zoneRepository.findAll();
        for (Zone z : zones) {
            zonesById.put(z.getId(), z);
            adjacency.put(z.getId(), new ArrayList<>());
        }

        // Рёбра внутри одного уровня — по близости прямоугольников.
        for (int i = 0; i < zones.size(); i++) {
            for (int j = i + 1; j < zones.size(); j++) {
                Zone a = zones.get(i);
                Zone b = zones.get(j);
                if (!a.getLevel().getId().equals(b.getLevel().getId())) {
                    continue;
                }
                if (rectGap(a, b) <= HORIZONTAL_GAP_THRESHOLD) {
                    double w = centerDistance(a, b);
                    addEdge(a.getId(), b.getId(), w);
                    addEdge(b.getId(), a.getId(), w);
                }
            }
        }

        // Каждая зона связывается с ближайшим соседом своего уровня (страховка от изоляции).
        for (Zone a : zones) {
            Zone nearest = null;
            double best = Double.MAX_VALUE;
            for (Zone b : zones) {
                if (a == b || !a.getLevel().getId().equals(b.getLevel().getId())) {
                    continue;
                }
                double d = centerDistance(a, b);
                if (d < best) {
                    best = d;
                    nearest = b;
                }
            }
            if (nearest != null) {
                addEdge(a.getId(), nearest.getId(), best);
                addEdge(nearest.getId(), a.getId(), best);
            }
        }

        // Вертикальные связи через лестницы и лифты соседних уровней.
        linkVertical(zones, ZoneType.STAIRS);
        linkVertical(zones, ZoneType.ELEVATOR);
    }

    /**
     * Гарантирует, что граф построен (страховка, если запрос пришёл до события готовности).
     */
    private synchronized void ensureGraph() {
        if (zonesById.isEmpty()) {
            buildGraph();
        }
    }

    /**
     * Соединяет зоны заданного вертикального типа на соседних уровнях.
     *
     * @param zones все зоны
     * @param type  {@link ZoneType#STAIRS} или {@link ZoneType#ELEVATOR}
     */
    private void linkVertical(List<Zone> zones, ZoneType type) {
        List<Zone> nodes = zones.stream().filter(z -> z.getType() == type).toList();
        // Отсортированные уникальные номера уровней — для определения соседства.
        List<Integer> levels = nodes.stream()
                .map(z -> z.getLevel().getNumber())
                .distinct()
                .sorted()
                .toList();
        for (Zone a : nodes) {
            for (Zone b : nodes) {
                if (a == b) {
                    continue;
                }
                int na = a.getLevel().getNumber();
                int nb = b.getLevel().getNumber();
                int ia = levels.indexOf(na);
                int ib = levels.indexOf(nb);
                // Соседние уровни в отсортированном списке (−1 и 1 считаются соседними).
                if (ib - ia == 1) {
                    double horiz = centerDistance(a, b);
                    double vert = Math.abs(a.getLevel().getElevationMeters()
                            - b.getLevel().getElevationMeters()) * VERTICAL_FACTOR;
                    double w = horiz + vert + 1.0;
                    addEdge(a.getId(), b.getId(), w);
                    addEdge(b.getId(), a.getId(), w);
                }
            }
        }
    }

    private void addEdge(Long from, Long to, double weight) {
        List<Edge> edges = adjacency.get(from);
        // Не дублировать ребро: оставляем меньший вес.
        for (int i = 0; i < edges.size(); i++) {
            if (edges.get(i).to().equals(to)) {
                if (weight < edges.get(i).weight()) {
                    edges.set(i, new Edge(to, weight));
                }
                return;
            }
        }
        edges.add(new Edge(to, weight));
    }

    /**
     * Маршрут между двумя зонами.
     *
     * @param request параметры запроса
     * @return маршрут
     */
    public RouteResponse route(RouteRequest request) {
        ensureGraph();
        Zone from = requireZone(request.fromZoneId());
        Zone to = requireZone(request.toZoneId());
        Set<Long> allowed = allowedZones(request.accessibleOnly());

        List<Long> path = dijkstra(from.getId(), to.getId(), allowed);
        if (path.isEmpty()) {
            throw new IllegalArgumentException(
                    "Маршрут не найден между зонами " + from.getId() + " и " + to.getId()
                            + (request.accessibleOnly() ? " (только доступная среда)" : ""));
        }
        return buildResponse(path);
    }

    /**
     * Маршрут через несколько точек (план визита).
     *
     * @param request параметры запроса
     * @return объединённый маршрут через все точки
     */
    public RouteResponse routeMulti(MultiRouteRequest request) {
        ensureGraph();
        Zone start = requireZone(request.fromZoneId());
        for (Long id : request.targetZoneIds()) {
            requireZone(id);
        }
        Set<Long> allowed = allowedZones(request.accessibleOnly());

        List<Long> order = new ArrayList<>(request.targetZoneIds());
        List<Long> fullPath = new ArrayList<>();
        fullPath.add(start.getId());

        Long current = start.getId();
        List<Long> remaining = new ArrayList<>(order);

        while (!remaining.isEmpty()) {
            Long next;
            if (request.optimize()) {
                // Greedy «ближайший сосед» по длине маршрута Дейкстры.
                Map<Long, Double> dist = dijkstraDistances(current, allowed);
                next = remaining.stream()
                        .min(Comparator.comparingDouble(id -> dist.getOrDefault(id, Double.MAX_VALUE)))
                        .orElseThrow();
            } else {
                next = remaining.get(0);
            }

            List<Long> leg = dijkstra(current, next, allowed);
            if (leg.isEmpty()) {
                throw new IllegalArgumentException(
                        "Маршрут не найден до зоны " + next
                                + (request.accessibleOnly() ? " (только доступная среда)" : ""));
            }
            // Пропускаем первый элемент leg — он совпадает с последним в fullPath.
            for (int i = 1; i < leg.size(); i++) {
                fullPath.add(leg.get(i));
            }
            current = next;
            remaining.remove(next);
        }

        return buildResponse(fullPath);
    }

    // ----------------------------------------------------------------------
    // Внутренняя логика графа
    // ----------------------------------------------------------------------

    private Set<Long> allowedZones(boolean accessibleOnly) {
        if (!accessibleOnly) {
            return zonesById.keySet();
        }
        Set<Long> allowed = new HashSet<>();
        for (Zone z : zonesById.values()) {
            if (z.isAccessible()) {
                allowed.add(z.getId());
            }
        }
        return allowed;
    }

    private Zone requireZone(Long id) {
        Zone z = zonesById.get(id);
        if (z == null) {
            throw new NotFoundException("Зона не найдена: " + id);
        }
        return z;
    }

    /**
     * Дейкстра: кратчайший путь между двумя зонами по разрешённому подмножеству.
     *
     * @param fromId  старт
     * @param toId    цель
     * @param allowed разрешённые зоны
     * @return список идентификаторов зон пути (пустой, если пути нет)
     */
    private List<Long> dijkstra(Long fromId, Long toId, Set<Long> allowed) {
        if (!allowed.contains(fromId) || !allowed.contains(toId)) {
            return List.of();
        }
        Map<Long, Double> dist = new HashMap<>();
        Map<Long, Long> prev = new HashMap<>();
        PriorityQueue<long[]> pq = new PriorityQueue<>(Comparator.comparingDouble(a -> Double.longBitsToDouble(a[1])));
        dist.put(fromId, 0.0);
        pq.add(new long[]{fromId, Double.doubleToLongBits(0.0)});

        while (!pq.isEmpty()) {
            long[] top = pq.poll();
            Long u = top[0];
            double d = Double.longBitsToDouble(top[1]);
            if (d > dist.getOrDefault(u, Double.MAX_VALUE)) {
                continue;
            }
            if (u.equals(toId)) {
                break;
            }
            for (Edge e : adjacency.getOrDefault(u, List.of())) {
                if (!allowed.contains(e.to())) {
                    continue;
                }
                double nd = d + e.weight();
                if (nd < dist.getOrDefault(e.to(), Double.MAX_VALUE)) {
                    dist.put(e.to(), nd);
                    prev.put(e.to(), u);
                    pq.add(new long[]{e.to(), Double.doubleToLongBits(nd)});
                }
            }
        }

        if (!dist.containsKey(toId)) {
            return List.of();
        }
        // Восстановление пути.
        List<Long> path = new ArrayList<>();
        Long cur = toId;
        while (cur != null) {
            path.add(cur);
            cur = prev.get(cur);
        }
        Collections.reverse(path);
        return path;
    }

    /**
     * Дейкстра: расстояния от старта до всех достижимых зон.
     *
     * @param fromId  старт
     * @param allowed разрешённые зоны
     * @return карта «зона → расстояние»
     */
    private Map<Long, Double> dijkstraDistances(Long fromId, Set<Long> allowed) {
        Map<Long, Double> dist = new HashMap<>();
        if (!allowed.contains(fromId)) {
            return dist;
        }
        PriorityQueue<long[]> pq = new PriorityQueue<>(Comparator.comparingDouble(a -> Double.longBitsToDouble(a[1])));
        dist.put(fromId, 0.0);
        pq.add(new long[]{fromId, Double.doubleToLongBits(0.0)});
        while (!pq.isEmpty()) {
            long[] top = pq.poll();
            Long u = top[0];
            double d = Double.longBitsToDouble(top[1]);
            if (d > dist.getOrDefault(u, Double.MAX_VALUE)) {
                continue;
            }
            for (Edge e : adjacency.getOrDefault(u, List.of())) {
                if (!allowed.contains(e.to())) {
                    continue;
                }
                double nd = d + e.weight();
                if (nd < dist.getOrDefault(e.to(), Double.MAX_VALUE)) {
                    dist.put(e.to(), nd);
                    pq.add(new long[]{e.to(), Double.doubleToLongBits(nd)});
                }
            }
        }
        return dist;
    }

    /**
     * Превращает путь (список зон) в ответ с шагами и инструкциями.
     *
     * @param path идентификаторы зон пути
     * @return маршрут
     */
    private RouteResponse buildResponse(List<Long> path) {
        List<RouteStep> steps = new ArrayList<>();
        double total = 0.0;
        for (int i = 0; i < path.size(); i++) {
            Zone z = zonesById.get(path.get(i));
            Integer prevLevel = i > 0 ? zonesById.get(path.get(i - 1)).getLevel().getNumber() : null;
            steps.add(new RouteStep(
                    z.getId(),
                    z.getLevel().getNumber(),
                    instruction(z, i, path.size(), prevLevel),
                    new RouteStep.Geometry(z.getX(), z.getZ(), z.getWidth(), z.getDepth())
            ));
            if (i > 0) {
                total += edgeWeight(path.get(i - 1), path.get(i));
            }
        }
        int seconds = (int) Math.round(total / WALK_SPEED);
        return new RouteResponse(round(total), seconds, steps);
    }

    /**
     * Формирует текстовую инструкцию для шага маршрута.
     */
    private String instruction(Zone z, int index, int size, Integer prevLevel) {
        if (index == 0) {
            return "Старт: " + z.getName();
        }
        if (index == size - 1) {
            return "Цель: " + z.getName();
        }
        int level = z.getLevel().getNumber();
        if (prevLevel != null && prevLevel != level) {
            String verb = level > prevLevel ? "Поднимитесь" : "Спуститесь";
            return verb + " на уровень " + level + " (" + z.getName() + ")";
        }
        if (z.getType() == ZoneType.AVENUE) {
            return "Идите по Проспекту";
        }
        return "Двигайтесь через «" + z.getName() + "»";
    }

    private double edgeWeight(Long from, Long to) {
        for (Edge e : adjacency.getOrDefault(from, List.of())) {
            if (e.to().equals(to)) {
                return e.weight();
            }
        }
        return 0.0;
    }

    // ----------------------------------------------------------------------
    // Геометрия прямоугольников
    // ----------------------------------------------------------------------

    /** Расстояние между центрами зон. */
    private static double centerDistance(Zone a, Zone b) {
        double dx = a.getX() - b.getX();
        double dz = a.getZ() - b.getZ();
        return Math.sqrt(dx * dx + dz * dz);
    }

    /** Зазор между прямоугольниками зон (0, если пересекаются). */
    private static double rectGap(Zone a, Zone b) {
        double dx = Math.max(0, Math.abs(a.getX() - b.getX()) - (a.getWidth() + b.getWidth()) / 2.0);
        double dz = Math.max(0, Math.abs(a.getZ() - b.getZ()) - (a.getDepth() + b.getDepth()) / 2.0);
        return Math.sqrt(dx * dx + dz * dz);
    }

    private static double round(double v) {
        return Math.round(v * 10.0) / 10.0;
    }
}
