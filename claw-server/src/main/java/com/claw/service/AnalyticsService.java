package com.claw.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.claw.entity.DispatchTask;
import com.claw.entity.FaultAlert;
import com.claw.entity.Vehicle;
import com.claw.mapper.DispatchTaskMapper;
import com.claw.mapper.FaultAlertMapper;
import com.claw.mapper.VehicleMapper;
import com.claw.dto.response.DashboardResponse;
import java.math.BigDecimal;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;

@Service
public class AnalyticsService {
    private final VehicleMapper vehicleMapper;
    private final DispatchTaskMapper taskMapper;
    private final FaultAlertMapper alertMapper;

    public DashboardResponse getDashboardData() {
        long totalVehicles = this.vehicleMapper.selectCount(null);
        long standbyCount = this.vehicleMapper.selectCount(new LambdaQueryWrapper<Vehicle>().eq(Vehicle::getStatus, "standby"));
        long deliveringCount = this.vehicleMapper.selectCount(new LambdaQueryWrapper<Vehicle>().eq(Vehicle::getStatus, "delivering"));
        long chargingCount = this.vehicleMapper.selectCount(new LambdaQueryWrapper<Vehicle>().eq(Vehicle::getStatus, "charging"));
        long faultCount = this.vehicleMapper.selectCount(new LambdaQueryWrapper<Vehicle>().eq(Vehicle::getStatus, "fault"));

        LocalDateTime todayStart = LocalDateTime.of(LocalDate.now(), LocalTime.MIN);
        long todayOrders = this.taskMapper.selectCount(new LambdaQueryWrapper<DispatchTask>().ge(DispatchTask::getCreatedAt, todayStart));

        long totalTasks = this.taskMapper.selectCount(null);
        long completedTasks = this.taskMapper.selectCount(new LambdaQueryWrapper<DispatchTask>().eq(DispatchTask::getStatus, "completed"));
        double completionRate = totalTasks > 0 ? Math.round(completedTasks * 1000.0 / totalTasks) / 10.0 : 0.0;

        List<DispatchTask> completed = this.taskMapper.selectList(
                new LambdaQueryWrapper<DispatchTask>()
                        .eq(DispatchTask::getStatus, "completed")
                        .isNotNull(DispatchTask::getCompletedTime)
                        .isNotNull(DispatchTask::getCreatedAt)
                        .last("LIMIT 100"));
        long avgDeliveryTime = 0;
        if (!completed.isEmpty()) {
            long totalMinutes = 0;
            int count = 0;
            for (DispatchTask t : completed) {
                long minutes = Duration.between(t.getCreatedAt(), t.getCompletedTime()).toMinutes();
                if (minutes > 0 && minutes < 1440) {
                    totalMinutes += minutes;
                    count++;
                }
            }
            avgDeliveryTime = count > 0 ? totalMinutes / count : 0;
        }

        List<Vehicle> allVehicles = this.vehicleMapper.selectList(null);
        double totalEnergyConsumption = 0;
        for (Vehicle v : allVehicles) {
            if (v.getBattery() != null) {
                totalEnergyConsumption += (100 - v.getBattery().doubleValue());
            }
        }

        LinkedHashMap<String, Long> statusDist = new LinkedHashMap<>();
        statusDist.put("standby", standbyCount);
        statusDist.put("delivering", deliveringCount);
        statusDist.put("charging", chargingCount);
        statusDist.put("fault", faultCount);

        long pendingTasks = this.taskMapper.selectCount(new LambdaQueryWrapper<DispatchTask>().eq(DispatchTask::getStatus, "pending"));
        long executingTasks = this.taskMapper.selectCount(new LambdaQueryWrapper<DispatchTask>().eq(DispatchTask::getStatus, "executing"));
        long unconfirmedAlerts = this.alertMapper.selectCount(new LambdaQueryWrapper<FaultAlert>().eq(FaultAlert::getStatus, "unconfirmed"));

        // 按小时分布
        List<DispatchTask> todayTasks = this.taskMapper.selectList(
                new LambdaQueryWrapper<DispatchTask>().ge(DispatchTask::getCreatedAt, todayStart));
        int[] hourCounts = new int[24];
        for (DispatchTask t : todayTasks) {
            if (t.getCreatedAt() != null) {
                hourCounts[t.getCreatedAt().getHour()]++;
            }
        }
        ArrayList<DashboardResponse.HourlyOrder> hourlyOrders = new ArrayList<>();
        for (int h = 6; h <= 22; h += 2) {
            hourlyOrders.add(DashboardResponse.HourlyOrder.builder()
                    .hour(String.format("%02d:00", h))
                    .count(hourCounts[h])
                    .build());
        }

        // 区域分布
        Map<String, Long> regionMap = new LinkedHashMap<>();
        List<DispatchTask> allTasks = this.taskMapper.selectList(
                new LambdaQueryWrapper<DispatchTask>().isNotNull(DispatchTask::getDestination).last("LIMIT 500"));
        for (DispatchTask t : allTasks) {
            String dest = t.getDestination();
            if (dest != null && !dest.isEmpty()) {
                regionMap.merge(dest, 1L, Long::sum);
            }
        }
        ArrayList<DashboardResponse.RegionCount> regionDistribution = new ArrayList<>();
        regionMap.entrySet().stream()
                .sorted((a, b) -> Long.compare(b.getValue(), a.getValue()))
                .limit(5)
                .forEach(e -> regionDistribution.add(DashboardResponse.RegionCount.builder()
                        .region(e.getKey())
                        .count(e.getValue())
                        .build()));

        // TOP车辆
        ArrayList<DashboardResponse.TopVehicle> topVehicles = new ArrayList<>();
        List<Vehicle> topList = this.vehicleMapper.selectList(
                new LambdaQueryWrapper<Vehicle>().orderByDesc(Vehicle::getMileage).last("LIMIT 4"));
        for (Vehicle v : topList) {
            topVehicles.add(DashboardResponse.TopVehicle.builder()
                    .id(v.getId())
                    .name(v.getName())
                    .km(v.getMileage() != null ? v.getMileage() : BigDecimal.ZERO)
                    .build());
        }

        // 最近任务
        ArrayList<DashboardResponse.RecentTask> recentTasks = new ArrayList<>();
        List<DispatchTask> tasks = this.taskMapper.selectList(
                new LambdaQueryWrapper<DispatchTask>().orderByDesc(DispatchTask::getCreatedAt).last("LIMIT 5"));
        for (DispatchTask t : tasks) {
            recentTasks.add(DashboardResponse.RecentTask.builder()
                    .id(t.getId())
                    .name(t.getDestination() != null ? t.getDestination() : "Task-" + t.getId())
                    .destination(t.getDestination())
                    .status(t.getStatus())
                    .executeTime(t.getCreatedAt() != null ? t.getCreatedAt().toString() : "")
                    .build());
        }

        // AI洞察
        ArrayList<DashboardResponse.AiInsight> aiInsights = new ArrayList<>();
        if (faultCount > 0) {
            aiInsights.add(DashboardResponse.AiInsight.builder()
                    .id(1).type("warning").title("故障预警")
                    .description("当前有" + faultCount + "辆故障车辆，建议尽快安排检修")
                    .build());
        }
        long lowBattery = this.vehicleMapper.selectCount(
                new LambdaQueryWrapper<Vehicle>().lt(Vehicle::getBattery, 20).ne(Vehicle::getStatus, "charging"));
        if (lowBattery > 0) {
            aiInsights.add(DashboardResponse.AiInsight.builder()
                    .id(2).type("warning").title("电量预警")
                    .description(lowBattery + "辆车辆电量低于20%，建议尽快安排充电")
                    .build());
        }
        if (completionRate >= 90) {
            aiInsights.add(DashboardResponse.AiInsight.builder()
                    .id(3).type("success").title("配送效率")
                    .description("当前任务完成率" + completionRate + "%，运营状况良好")
                    .build());
        }

        return DashboardResponse.builder()
                .totalVehicles(totalVehicles)
                .todayOrders(todayOrders)
                .completionRate(completionRate)
                .avgDeliveryTime(avgDeliveryTime)
                .totalEnergyConsumption(Math.round(totalEnergyConsumption * 10.0) / 10.0)
                .vehicleStatusDistribution(statusDist)
                .pendingTasks(pendingTasks)
                .executingTasks(executingTasks)
                .completedTasks(completedTasks)
                .unconfirmedAlerts(unconfirmedAlerts)
                .hourlyOrders(hourlyOrders)
                .regionDistribution(regionDistribution)
                .topVehicles(topVehicles)
                .recentTasks(recentTasks)
                .aiInsights(aiInsights)
                .build();
    }

    public AnalyticsService(VehicleMapper vehicleMapper, DispatchTaskMapper taskMapper, FaultAlertMapper alertMapper) {
        this.vehicleMapper = vehicleMapper;
        this.taskMapper = taskMapper;
        this.alertMapper = alertMapper;
    }
}
