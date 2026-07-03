package com.claw.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.claw.dto.request.ExecutePlanRequest;
import com.claw.entity.DispatchTask;
import com.claw.entity.Vehicle;
import com.claw.mapper.DispatchTaskMapper;
import com.claw.mapper.VehicleMapper;
import com.claw.service.WebSocketService;
import com.claw.dto.response.OptimizeResponse;
import java.io.Serializable;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.Date;
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class DispatchPlanService {
    private final VehicleMapper vehicleMapper;
    private final DispatchTaskMapper taskMapper;
    private final WebSocketService webSocketService;

    public OptimizeResponse optimize(String targetArea, int vehicleCount, String priority, Long userId) {
        List<Vehicle> standbyVehicles = this.vehicleMapper.selectList(new LambdaQueryWrapper<Vehicle>().eq(Vehicle::getStatus, "standby").ge(Vehicle::getBattery, new BigDecimal("20")).orderByDesc(Vehicle::getBattery).last("LIMIT " + Math.min(Math.max(vehicleCount, 1), 100)));
        List<OptimizeResponse.VehicleInfo> selectedVehicles = standbyVehicles.stream()
                .map(v -> OptimizeResponse.VehicleInfo.builder()
                        .vehicleId(v.getId())
                        .name(v.getName())
                        .battery(v.getBattery())
                        .location(v.getLocation())
                        .mileage(v.getMileage())
                        .build())
                .collect(Collectors.toList());
        double optimizationScore = this.calculateOptimizationScore(standbyVehicles, vehicleCount);
        return OptimizeResponse.builder()
                .planId("DP-" + System.currentTimeMillis())
                .targetArea(targetArea)
                .priority(priority != null ? priority : "medium")
                .vehicles(selectedVehicles)
                .vehicleCount(selectedVehicles.size())
                .optimizationScore(optimizationScore)
                .estimatedDuration(this.estimateDuration(targetArea, selectedVehicles.size()))
                .createdAt(new Date())
                .build();
    }

    @Transactional
    public List<DispatchTask> executePlan(ExecutePlanRequest plan, Long userId) {
        String planId = plan.getPlanId();
        String targetArea = plan.getTargetArea();
        String priority = plan.getPriority();
        ArrayList<DispatchTask> createdTasks = new ArrayList<DispatchTask>();
        for (ExecutePlanRequest.VehicleAssignment va : plan.getVehicles()) {
            String vehicleId = va.getVehicleId();
            DispatchTask task = new DispatchTask();
            task.setId("T-" + planId + "-" + vehicleId);
            task.setName(targetArea + " \u534f\u540c\u914d\u9001");
            task.setStatus("confirmed");
            task.setDestination(targetArea);
            task.setVehicleId(vehicleId);
            task.setPriority(priority);
            task.setCreatorId(userId);
            this.taskMapper.insert(task);
            Vehicle vehicle = (Vehicle)this.vehicleMapper.selectById((Serializable)(vehicleId));
            if (vehicle != null && "standby".equals(vehicle.getStatus())) {
                vehicle.setStatus("delivering");
                this.vehicleMapper.updateById(vehicle);
                this.webSocketService.broadcastVehicleUpdate(vehicleId, "delivering");
            }
            createdTasks.add(task);
        }
        return createdTasks;
    }

    private double calculateOptimizationScore(List<Vehicle> vehicles, int requestedCount) {
        if (vehicles.isEmpty()) {
            return 0.0;
        }
        double avgBattery = vehicles.stream().mapToDouble(v -> v.getBattery().doubleValue()).average().orElse(0.0);
        double coverageRatio = (double)vehicles.size() / (double)requestedCount;
        return Math.min(1.0, avgBattery / 100.0 * 0.6 + coverageRatio * 0.4);
    }

    private int estimateDuration(String area, int vehicleCount) {
        return Math.max(15, 60 / Math.max(1, vehicleCount));
    }

    public DispatchPlanService(VehicleMapper vehicleMapper, DispatchTaskMapper taskMapper, WebSocketService webSocketService) {
        this.vehicleMapper = vehicleMapper;
        this.taskMapper = taskMapper;
        this.webSocketService = webSocketService;
    }
}
