package com.claw.service;

import com.claw.entity.DispatchTask;
import com.claw.entity.TaskRoute;
import com.claw.entity.Vehicle;
import com.claw.entity.VehicleTrack;
import com.claw.mapper.DispatchTaskMapper;
import com.claw.mapper.VehicleMapper;
import com.claw.mapper.VehicleTrackMapper;
import java.io.Serializable;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

@Service
public class PositionSimulator {
    private static final Logger log = LoggerFactory.getLogger(PositionSimulator.class);
    private final RouteService routeService;
    private final VehicleMapper vehicleMapper;
    private final VehicleTrackMapper trackMapper;
    private final DispatchTaskMapper taskMapper;
    private final WebSocketService webSocketService;
    private final Random rand = new Random();
    // 安全修复：使用任务ID作为锁键，防止并发执行
    private final Set<String> processingTasks = ConcurrentHashMap.newKeySet();

    public PositionSimulator(RouteService routeService, VehicleMapper vehicleMapper,
                              VehicleTrackMapper trackMapper, DispatchTaskMapper taskMapper,
                              WebSocketService webSocketService) {
        this.routeService = routeService;
        this.vehicleMapper = vehicleMapper;
        this.trackMapper = trackMapper;
        this.taskMapper = taskMapper;
        this.webSocketService = webSocketService;
    }

    @Scheduled(fixedRate = 3000)
    public void tick() {
        List<TaskRoute> inProgress = routeService.getInProgressRoutes();
        for (TaskRoute route : inProgress) {
            String taskId = route.getTaskId();
            // 安全修复：使用并发控制防止同一任务被并行处理
            if (!processingTasks.add(taskId)) {
                continue; // 该任务正在被处理，跳过
            }
            try {
                int increment = 2 + rand.nextInt(4); // 2-5% per tick
                TaskRoute updated = routeService.advanceProgress(taskId, increment);
                if (updated == null) continue;

                // Find the vehicle assigned to this task
                String vehicleId = findVehicleForTask(taskId);
                if (vehicleId == null) continue;

                // Update vehicle position
                Vehicle vehicle = vehicleMapper.selectById((Serializable) vehicleId);
                if (vehicle != null) {
                    vehicle.setLatitude(updated.getCurrentLat());
                    vehicle.setLongitude(updated.getCurrentLng());
                    vehicle.setLastUpdate(LocalDateTime.now());
                    vehicleMapper.updateById(vehicle);
                }

                // Record track point
                VehicleTrack track = new VehicleTrack();
                track.setVehicleId(vehicleId);
                track.setLatitude(updated.getCurrentLat());
                track.setLongitude(updated.getCurrentLng());
                track.setSpeed(BigDecimal.valueOf(10 + rand.nextInt(10)));
                track.setHeading(BigDecimal.valueOf(rand.nextDouble() * 360).setScale(2, RoundingMode.HALF_UP));
                track.setBattery(vehicle != null ? vehicle.getBattery() : BigDecimal.ZERO);
                trackMapper.insert(track);

                // Broadcast position via WebSocket
                webSocketService.broadcastVehiclePosition(Map.of(
                    "vehicleId", vehicleId,
                    "taskId", taskId,
                    "latitude", updated.getCurrentLat().doubleValue(),
                    "longitude", updated.getCurrentLng().doubleValue(),
                    "heading", track.getHeading().doubleValue(),
                    "speed", track.getSpeed().doubleValue(),
                    "progress", updated.getProgressPct(),
                    "timestamp", System.currentTimeMillis()
                ));

                // If route completed, update task and vehicle status
                if ("completed".equals(updated.getStatus())) {
                    routeService.completeRoute(taskId);
                    // Update DispatchTask status to completed
                    DispatchTask task = taskMapper.selectById(taskId);
                    if (task != null && "executing".equals(task.getStatus())) {
                        task.setStatus("completed");
                        task.setUpdatedAt(LocalDateTime.now());
                        taskMapper.updateById(task);
                    }
                    if (vehicle != null) {
                        vehicle.setStatus("standby");
                        vehicle.setLastUpdate(LocalDateTime.now());
                        vehicleMapper.updateById(vehicle);
                    }
                    webSocketService.broadcastVehicleUpdate(vehicleId, "standby");
                }
            } finally {
                processingTasks.remove(taskId);
            }
        }
    }

    private String findVehicleForTask(String taskId) {
        try {
            DispatchTask task = taskMapper.selectById(taskId);
            return task != null ? task.getVehicleId() : null;
        } catch (Exception e) {
            log.warn("Failed to find vehicle for task {}: {}", taskId, e.getMessage());
            return null;
        }
    }
}
