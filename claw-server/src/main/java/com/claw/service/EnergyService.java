package com.claw.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.claw.common.GeoUtils;
import com.claw.entity.ChargingStation;
import com.claw.entity.Vehicle;
import com.claw.mapper.ChargingStationMapper;
import com.claw.mapper.VehicleMapper;
import com.claw.dto.response.EnergyOptimizationResponse;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Collectors;
import org.springframework.stereotype.Service;

@Service
public class EnergyService {
    private final ChargingStationMapper stationMapper;
    private final VehicleMapper vehicleMapper;

    public List<ChargingStation> listStations() {
        return this.stationMapper.selectList(null);
    }

    public ChargingStation getStation(Long id) {
        return (ChargingStation)this.stationMapper.selectById(id);
    }

    public ChargingStation createStation(ChargingStation station) {
        this.stationMapper.insert(station);
        return station;
    }

    public ChargingStation updateStation(Long id, ChargingStation station) {
        station.setId(id);
        this.stationMapper.updateById(station);
        return station;
    }

    public void deleteStation(Long id) {
        this.stationMapper.deleteById(id);
    }

    public EnergyOptimizationResponse getOptimization() {
        List<Vehicle> vehicles = this.vehicleMapper.selectList(null);
        List<ChargingStation> stations = this.stationMapper.selectList(new LambdaQueryWrapper<ChargingStation>().eq(ChargingStation::getStatus, (Object)1));
        long lowBatteryCount = vehicles.stream().filter(v -> v.getBattery() != null && v.getBattery().compareTo(new BigDecimal("20")) < 0).count();
        long chargingCount = vehicles.stream().filter(v -> "charging".equals(v.getStatus())).count();
        long needChargingCount = vehicles.stream().filter(v -> v.getBattery() != null && v.getBattery().compareTo(new BigDecimal("30")) < 0 && !"charging".equals(v.getStatus())).count();
        int totalSlots = stations.stream().mapToInt(ChargingStation::getTotalSlots).sum();
        int availableSlots = stations.stream().mapToInt(ChargingStation::getAvailableSlots).sum();
        int queueCount = stations.stream().mapToInt(ChargingStation::getQueueCount).sum();
        double avgBattery = vehicles.stream().mapToDouble(v -> v.getBattery() != null ? v.getBattery().doubleValue() : 0.0).average().orElse(0.0);
        List<EnergyOptimizationResponse.ChargingRecommendation> recommendations = this.generateRecommendations(vehicles, stations);
        return EnergyOptimizationResponse.builder()
                .totalVehicles(vehicles.size())
                .lowBatteryCount(lowBatteryCount)
                .chargingCount(chargingCount)
                .needChargingCount(needChargingCount)
                .avgBattery((double)Math.round(avgBattery * 10.0) / 10.0)
                .totalChargingSlots(totalSlots)
                .availableSlots(availableSlots)
                .queueCount(queueCount)
                .utilizationRate(totalSlots > 0 ? (double)Math.round((1.0 - (double)availableSlots / (double)totalSlots) * 1000.0) / 10.0 : 0.0)
                .recommendations(recommendations)
                .build();
    }

    private List<EnergyOptimizationResponse.ChargingRecommendation> generateRecommendations(List<Vehicle> vehicles, List<ChargingStation> stations) {
        ArrayList<EnergyOptimizationResponse.ChargingRecommendation> recs = new ArrayList<>();
        for (Vehicle v : vehicles) {
            ChargingStation bestStation;
            if (v.getBattery() == null || v.getBattery().compareTo(new BigDecimal("30")) >= 0 || "charging".equals(v.getStatus()) || (bestStation = this.findNearestStation(v, stations)) == null) continue;
            recs.add(EnergyOptimizationResponse.ChargingRecommendation.builder()
                    .vehicleId(v.getId())
                    .vehicleName(v.getName())
                    .battery(v.getBattery())
                    .stationId(bestStation.getId())
                    .stationName(bestStation.getName())
                    .availableSlots(bestStation.getAvailableSlots())
                    .urgency(v.getBattery().compareTo(new BigDecimal("15")) < 0 ? "urgent" : "normal")
                    .build());
        }
        recs.sort((a, b) -> {
            if ("urgent".equals(a.getUrgency()) && !"urgent".equals(b.getUrgency())) return -1;
            if (!"urgent".equals(a.getUrgency()) && "urgent".equals(b.getUrgency())) return 1;
            return a.getBattery().compareTo(b.getBattery());
        });
        return recs;
    }

    private ChargingStation findNearestStation(Vehicle vehicle, List<ChargingStation> stations) {
        if (vehicle.getLatitude() == null || vehicle.getLongitude() == null || stations.isEmpty()) {
            return stations.isEmpty() ? null : stations.get(0);
        }
        ChargingStation nearest = null;
        double minDist = Double.MAX_VALUE;
        for (ChargingStation s : stations) {
            double dist;
            if (s.getAvailableSlots() <= 0 || !((dist = GeoUtils.haversine(vehicle.getLatitude().doubleValue(), vehicle.getLongitude().doubleValue(), s.getLatitude().doubleValue(), s.getLongitude().doubleValue())) < minDist)) continue;
            minDist = dist;
            nearest = s;
        }
        return nearest != null ? nearest : stations.get(0);
    }

    public EnergyService(ChargingStationMapper stationMapper, VehicleMapper vehicleMapper) {
        this.stationMapper = stationMapper;
        this.vehicleMapper = vehicleMapper;
    }
}
