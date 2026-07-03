package com.claw.schedule;

import com.claw.dto.response.GeofenceViolationResponse;
import com.claw.entity.FaultAlert;
import com.claw.entity.Vehicle;
import com.claw.mapper.FaultAlertMapper;
import com.claw.mapper.SysUserMapper;
import com.claw.mapper.VehicleMapper;
import com.claw.service.GeofenceService;
import com.claw.service.MaintenancePredictionService;
import com.claw.service.WebSocketService;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
public class ScheduledTasks {
    private static final Logger log = LoggerFactory.getLogger(ScheduledTasks.class);
    private final VehicleMapper vehicleMapper;
    private final FaultAlertMapper alertMapper;
    private final SysUserMapper userMapper;
    private final WebSocketService webSocketService;
    private final GeofenceService geofenceService;
    private final MaintenancePredictionService predictionService;

    @Scheduled(fixedRate=300000L)
    public void checkLowBatteryVehicles() {
        log.info("定时任务: 检查低电量车辆");
        try {
            List<Long> adminIds = this.getAdminUserIds();
            List<Vehicle> vehicles = this.vehicleMapper.selectList(null);
            for (Vehicle v : vehicles) {
                if (v.getBattery() == null || v.getBattery().compareTo(new BigDecimal("15")) >= 0 || "charging".equals(v.getStatus())) continue;
                // 去重：检查是否已存在该车辆的未确认低电量告警
                Long existing = this.alertMapper.selectCount(
                        new com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper<FaultAlert>()
                                .eq(FaultAlert::getVehicleId, v.getId())
                                .eq(FaultAlert::getLevel, "warning")
                                .eq(FaultAlert::getStatus, "unconfirmed")
                                .like(FaultAlert::getMessage, "电量"));
                if (existing > 0) continue;
                FaultAlert alert = new FaultAlert();
                alert.setId("A-BAT-" + System.currentTimeMillis() + "-" + v.getId());
                alert.setLevel("warning");
                alert.setMessage(String.format("%s 电量严重不足(%.0f%%)，建议立即充电", v.getName(), v.getBattery().doubleValue()));
                alert.setVehicleId(v.getId());
                alert.setStatus("unconfirmed");
                this.alertMapper.insert(alert);
                for (Long userId : adminIds) {
                    this.webSocketService.pushNewAlert(userId, Map.of("alertId", alert.getId(), "level", "warning", "message", alert.getMessage(), "vehicleId", v.getId(), "timestamp", System.currentTimeMillis()));
                }
            }
        } catch (Exception e) {
            log.error("低电量车辆检查失败", (Throwable)e);
        }
    }

    @Scheduled(fixedRate=600000L)
    public void checkGeofenceViolations() {
        log.info("定时任务: 检查围栏违规");
        try {
            List<Long> adminIds = this.getAdminUserIds();
            List<GeofenceViolationResponse> violations = this.geofenceService.checkViolations();
            if (!violations.isEmpty()) {
                for (GeofenceViolationResponse v : violations) {
                    for (Long userId : adminIds) {
                        this.webSocketService.pushNewAlert(userId, Map.of("type", "geofence_violation", "vehicleId", v.getVehicleId(), "vehicleName", v.getVehicleName(), "geofenceName", v.getGeofenceName(), "violationType", v.getType(), "timestamp", System.currentTimeMillis()));
                    }
                }
            }
        }
        catch (Exception e) {
            log.error("围栏违规检查失败", (Throwable)e);
        }
    }

    @Scheduled(cron="0 0 2 * * ?")
    public void refreshMaintenancePredictions() {
        log.info("定时任务: 刷新维护预测数据");
        try {
            this.predictionService.refreshPredictions();
        }
        catch (Exception e) {
            log.error("维护预测刷新失败", (Throwable)e);
        }
    }

    @Scheduled(fixedRate=300000L)
    public void checkStaleVehicles() {
        log.info("定时任务: 检查长时间无更新车辆");
        List<Long> adminIds = this.getAdminUserIds();
        LocalDateTime threshold = LocalDateTime.now().minusHours(2L);
        List<Vehicle> vehicles = this.vehicleMapper.selectList(null);
        for (Vehicle v : vehicles) {
            if (v.getLastUpdate() == null || !v.getLastUpdate().isBefore(threshold) || "standby".equals(v.getStatus())) continue;
            for (Long userId : adminIds) {
                this.webSocketService.pushNewAlert(userId, Map.of("type", "stale_vehicle", "vehicleId", v.getId(), "vehicleName", v.getName(), "lastUpdate", v.getLastUpdate().toString(), "message", v.getName() + " 已超过2小时无数据更新", "timestamp", System.currentTimeMillis()));
            }
        }
    }

    public ScheduledTasks(VehicleMapper vehicleMapper, FaultAlertMapper alertMapper, SysUserMapper userMapper, WebSocketService webSocketService, GeofenceService geofenceService, MaintenancePredictionService predictionService) {
        this.vehicleMapper = vehicleMapper;
        this.alertMapper = alertMapper;
        this.userMapper = userMapper;
        this.webSocketService = webSocketService;
        this.geofenceService = geofenceService;
        this.predictionService = predictionService;
    }

    private List<Long> getAdminUserIds() {
        try {
            List<Long> ids = this.userMapper.selectAdminUserIds();
            return ids.isEmpty() ? List.of(1L) : ids;
        } catch (Exception e) {
            log.warn("查询管理员用户失败，使用默认ID", e);
            return List.of(1L);
        }
    }
}
