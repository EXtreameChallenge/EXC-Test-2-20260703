package com.claw.dto.response;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class RealtimePositionResponse {
    private String vehicleId;
    private String name;
    private String status;
    private BigDecimal battery;
    private BigDecimal latitude;
    private BigDecimal longitude;
    private int heading;
    private BigDecimal speed;
    private LocalDateTime lastUpdate;
}
