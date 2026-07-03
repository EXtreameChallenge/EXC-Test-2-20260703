package com.claw.dto.response;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class DashboardResponse {
    private long totalVehicles;
    private long todayOrders;
    private double completionRate;
    private long avgDeliveryTime;
    private double totalEnergyConsumption;
    private Map<String, Long> vehicleStatusDistribution;
    private long pendingTasks;
    private long executingTasks;
    private long completedTasks;
    private long unconfirmedAlerts;
    private List<HourlyOrder> hourlyOrders;
    private List<RegionCount> regionDistribution;
    private List<TopVehicle> topVehicles;
    private List<RecentTask> recentTasks;
    private List<AiInsight> aiInsights;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class HourlyOrder {
        private String hour;
        private int count;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RegionCount {
        private String region;
        private long count;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class TopVehicle {
        private String id;
        private String name;
        private BigDecimal km;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RecentTask {
        private String id;
        private String name;
        private String destination;
        private String status;
        private String executeTime;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AiInsight {
        private int id;
        private String type;
        private String title;
        private String description;
    }
}
