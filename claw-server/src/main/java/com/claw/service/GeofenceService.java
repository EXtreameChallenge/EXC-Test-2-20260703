package com.claw.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.claw.common.GeoUtils;
import com.claw.entity.Geofence;
import com.claw.entity.Vehicle;
import com.claw.mapper.GeofenceMapper;
import com.claw.mapper.VehicleMapper;
import com.claw.dto.response.GeofenceViolationResponse;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class GeofenceService {
    private final GeofenceMapper geofenceMapper;
    private final VehicleMapper vehicleMapper;
    private final WebSocketService webSocketService;

    public List<Geofence> listGeofences() {
        return this.geofenceMapper.selectList(new LambdaQueryWrapper<Geofence>().orderByDesc(Geofence::getCreatedAt));
    }

    public Geofence getGeofence(Long id) {
        return (Geofence)this.geofenceMapper.selectById(id);
    }

    public Geofence createGeofence(Geofence geofence) {
        if (geofence.getStatus() == null) {
            geofence.setStatus(1);
        }
        this.geofenceMapper.insert(geofence);
        return geofence;
    }

    public Geofence updateGeofence(Long id, Geofence geofence) {
        // 安全修复：检查围栏是否存在
        Geofence existing = this.geofenceMapper.selectById(id);
        if (existing == null) {
            throw new com.claw.common.BusinessException(com.claw.common.ErrorCode.NOT_FOUND, "围栏不存在: " + id);
        }
        geofence.setId(id);
        this.geofenceMapper.updateById(geofence);
        return geofence;
    }

    public void deleteGeofence(Long id) {
        this.geofenceMapper.deleteById(id);
    }

    public List<GeofenceViolationResponse> checkViolations() {
        List<Geofence> activeFences = this.geofenceMapper.selectList(new LambdaQueryWrapper<Geofence>().eq(Geofence::getStatus, (Object)1));
        List<Vehicle> vehicles = this.vehicleMapper.selectList(null);
        ArrayList<GeofenceViolationResponse> violations = new ArrayList<>();
        for (Vehicle v : vehicles) {
            if (v.getLatitude() == null || v.getLongitude() == null) continue;
            for (Geofence f : activeFences) {
                boolean inside = this.isPointInFence(v.getLatitude(), v.getLongitude(), f.getBoundary());
                if ("forbidden".equals(f.getType()) && inside) {
                    violations.add(GeofenceViolationResponse.builder()
                            .vehicleId(v.getId())
                            .vehicleName(v.getName())
                            .geofenceId(f.getId())
                            .geofenceName(f.getName())
                            .type("enter_forbidden")
                            .timestamp(System.currentTimeMillis())
                            .build());
                    this.webSocketService.broadcastVehicleUpdate(v.getId(), "geofence_violation");
                }
                if ("allowed".equals(f.getType()) && !inside) {
                    violations.add(GeofenceViolationResponse.builder()
                            .vehicleId(v.getId())
                            .vehicleName(v.getName())
                            .geofenceId(f.getId())
                            .geofenceName(f.getName())
                            .type("leave_allowed")
                            .timestamp(System.currentTimeMillis())
                            .build());
                }
            }
        }
        return violations;
    }

    private boolean isPointInFence(BigDecimal lat, BigDecimal lng, String boundary) {
        if (boundary == null || boundary.isEmpty()) {
            return false;
        }
        try {
            String[] parts = boundary.split(";");
            if (parts.length == 2) {
                String[] center = parts[0].split(",");
                String radiusStr = parts[1];
                double cLat = Double.parseDouble(center[0]);
                double cLng = Double.parseDouble(center[1]);
                double radius = Double.parseDouble(radiusStr);
                double dist = GeoUtils.haversine(lat.doubleValue(), lng.doubleValue(), cLat, cLng);
                return dist <= radius;
            }
            return false;
        }
        catch (Exception e) {
            return false;
        }
    }

    public GeofenceService(GeofenceMapper geofenceMapper, VehicleMapper vehicleMapper, WebSocketService webSocketService) {
        this.geofenceMapper = geofenceMapper;
        this.vehicleMapper = vehicleMapper;
        this.webSocketService = webSocketService;
    }
}
