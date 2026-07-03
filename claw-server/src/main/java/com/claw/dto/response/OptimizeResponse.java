package com.claw.dto.response;

import java.math.BigDecimal;
import java.util.Date;
import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OptimizeResponse {
    private String planId;
    private String targetArea;
    private String priority;
    private List<VehicleInfo> vehicles;
    private int vehicleCount;
    private double optimizationScore;
    private int estimatedDuration;
    private Date createdAt;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class VehicleInfo {
        private String vehicleId;
        private String name;
        private BigDecimal battery;
        private String location;
        private BigDecimal mileage;
    }
}
