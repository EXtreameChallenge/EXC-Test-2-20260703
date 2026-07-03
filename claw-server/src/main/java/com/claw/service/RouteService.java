package com.claw.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.claw.common.GeoUtils;
import com.claw.entity.TaskRoute;
import com.claw.mapper.TaskRouteMapper;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RouteService {
    private static final Logger log = LoggerFactory.getLogger(RouteService.class);
    private final TaskRouteMapper routeMapper;
    private final ObjectMapper objectMapper = new ObjectMapper();
    private final Random rand = new Random();

    public RouteService(TaskRouteMapper routeMapper) {
        this.routeMapper = routeMapper;
    }

    @Transactional
    public TaskRoute createRoute(String taskId, BigDecimal startLat, BigDecimal startLng, String startName,
                                  BigDecimal endLat, BigDecimal endLng, String endName) {
        List<Map<String, Double>> waypoints = generateWaypoints(startLat, startLng, endLat, endLng);
        String waypointsJson;
        try {
            waypointsJson = objectMapper.writeValueAsString(waypoints);
        } catch (Exception e) {
            waypointsJson = "[]";
        }

        int totalDist = calculateTotalDistance(waypoints);
        int estimatedDuration = (int) (totalDist / 4.17); // ~15 km/h = 4.17 m/s

        TaskRoute route = new TaskRoute();
        route.setTaskId(taskId);
        route.setStartLat(startLat);
        route.setStartLng(startLng);
        route.setStartName(startName);
        route.setEndLat(endLat);
        route.setEndLng(endLng);
        route.setEndName(endName);
        route.setWaypoints(waypointsJson);
        route.setTotalDistanceM(totalDist);
        route.setEstimatedDurationS(estimatedDuration);
        route.setProgressPct(0);
        route.setCurrentLat(startLat);
        route.setCurrentLng(startLng);
        route.setStatus("planned");
        routeMapper.insert(route);
        return route;
    }

    public TaskRoute getRouteByTaskId(String taskId) {
        LambdaQueryWrapper<TaskRoute> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(TaskRoute::getTaskId, taskId);
        return routeMapper.selectOne(wrapper);
    }

    public TaskRoute getRouteById(Long id) {
        return routeMapper.selectById(id);
    }

    @Transactional
    public TaskRoute advanceProgress(String taskId, int incrementPct) {
        TaskRoute route = getRouteByTaskId(taskId);
        if (route == null || !"in_progress".equals(route.getStatus())) return route;

        int newProgress = Math.min(100, route.getProgressPct() + incrementPct);
        route.setProgressPct(newProgress);

        List<Map<String, Double>> waypoints = parseWaypoints(route.getWaypoints());
        if (!waypoints.isEmpty()) {
            Map<String, Double> pos = interpolatePosition(waypoints, newProgress);
            route.setCurrentLat(BigDecimal.valueOf(pos.get("lat")).setScale(6, RoundingMode.HALF_UP));
            route.setCurrentLng(BigDecimal.valueOf(pos.get("lng")).setScale(6, RoundingMode.HALF_UP));
        }

        if (newProgress >= 100) {
            route.setStatus("completed");
        }
        routeMapper.updateById(route);
        return route;
    }

    @Transactional
    public void startRoute(String taskId) {
        TaskRoute route = getRouteByTaskId(taskId);
        if (route != null && "planned".equals(route.getStatus())) {
            route.setStatus("in_progress");
            route.setProgressPct(0);
            routeMapper.updateById(route);
        }
    }

    @Transactional
    public void completeRoute(String taskId) {
        TaskRoute route = getRouteByTaskId(taskId);
        if (route != null) {
            route.setStatus("completed");
            route.setProgressPct(100);
            List<Map<String, Double>> waypoints = parseWaypoints(route.getWaypoints());
            if (!waypoints.isEmpty()) {
                Map<String, Double> last = waypoints.get(waypoints.size() - 1);
                route.setCurrentLat(BigDecimal.valueOf(last.get("lat")).setScale(6, RoundingMode.HALF_UP));
                route.setCurrentLng(BigDecimal.valueOf(last.get("lng")).setScale(6, RoundingMode.HALF_UP));
            }
            routeMapper.updateById(route);
        }
    }

    public List<TaskRoute> getInProgressRoutes() {
        LambdaQueryWrapper<TaskRoute> wrapper = new LambdaQueryWrapper<>();
        wrapper.eq(TaskRoute::getStatus, "in_progress");
        return routeMapper.selectList(wrapper);
    }

    // --- Internal helpers ---

    private List<Map<String, Double>> generateWaypoints(BigDecimal startLat, BigDecimal startLng,
                                                         BigDecimal endLat, BigDecimal endLng) {
        double sLat = startLat.doubleValue(), sLng = startLng.doubleValue();
        double eLat = endLat.doubleValue(), eLng = endLng.doubleValue();
        int numPoints = 10 + rand.nextInt(6); // 10-15
        List<Map<String, Double>> waypoints = new ArrayList<>();

        for (int i = 0; i <= numPoints; i++) {
            double t = (double) i / numPoints;
            double lat = sLat + (eLat - sLat) * t;
            double lng = sLng + (eLng - sLng) * t;
            if (i > 0 && i < numPoints) {
                double offsetLat = (rand.nextDouble() - 0.5) * 0.0003; // ~15m
                double offsetLng = (rand.nextDouble() - 0.5) * 0.0003;
                lat += offsetLat;
                lng += offsetLng;
            }
            Map<String, Double> pt = new HashMap<>();
            pt.put("lat", Math.round(lat * 1e6) / 1e6);
            pt.put("lng", Math.round(lng * 1e6) / 1e6);
            waypoints.add(pt);
        }
        return waypoints;
    }

    private int calculateTotalDistance(List<Map<String, Double>> waypoints) {
        double total = 0;
        for (int i = 1; i < waypoints.size(); i++) {
            Map<String, Double> a = waypoints.get(i - 1), b = waypoints.get(i);
            total += GeoUtils.haversine(a.get("lat"), a.get("lng"), b.get("lat"), b.get("lng"));
        }
        return (int) total;
    }

    private Map<String, Double> interpolatePosition(List<Map<String, Double>> waypoints, int progressPct) {
        double targetDist = progressPct / 100.0 * calculateTotalDistance(waypoints);
        double accumulated = 0;
        for (int i = 1; i < waypoints.size(); i++) {
            Map<String, Double> a = waypoints.get(i - 1), b = waypoints.get(i);
            double segDist = GeoUtils.haversine(a.get("lat"), a.get("lng"), b.get("lat"), b.get("lng"));
            if (accumulated + segDist >= targetDist) {
                double t = segDist > 0 ? (targetDist - accumulated) / segDist : 0;
                Map<String, Double> result = new HashMap<>();
                result.put("lat", a.get("lat") + (b.get("lat") - a.get("lat")) * t);
                result.put("lng", a.get("lng") + (b.get("lng") - a.get("lng")) * t);
                return result;
            }
            accumulated += segDist;
        }
        return waypoints.get(waypoints.size() - 1);
    }

    private List<Map<String, Double>> parseWaypoints(String json) {
        if (json == null || json.isBlank()) return Collections.emptyList();
        try {
            return objectMapper.readValue(json, new TypeReference<List<Map<String, Double>>>() {});
        } catch (Exception e) {
            log.warn("Failed to parse waypoints JSON: {}", e.getMessage());
            return Collections.emptyList();
        }
    }
}
