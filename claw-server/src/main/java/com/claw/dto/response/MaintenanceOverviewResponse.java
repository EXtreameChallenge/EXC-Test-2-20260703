package com.claw.dto.response;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class MaintenanceOverviewResponse {
    private int totalPredictions;
    private long criticalCount;
    private long warningCount;
    private long normalCount;
    private double avgHealthScore;
    private List<UrgentItem> urgentItems;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class UrgentItem {
        private Long id;
        private String vehicleId;
        private String component;
        private BigDecimal healthScore;
        private LocalDate predictedFailureDate;
        private String recommendation;
        private String status;
    }
}
