package com.claw.dto.response;

import java.math.BigDecimal;
import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EnergyOptimizationResponse {
    private int totalVehicles;
    private long lowBatteryCount;
    private long chargingCount;
    private long needChargingCount;
    private double avgBattery;
    private int totalChargingSlots;
    private int availableSlots;
    private int queueCount;
    private double utilizationRate;
    private List<ChargingRecommendation> recommendations;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ChargingRecommendation {
        private String vehicleId;
        private String vehicleName;
        private BigDecimal battery;
        private Long stationId;
        private String stationName;
        private int availableSlots;
        private String urgency;
    }
}
