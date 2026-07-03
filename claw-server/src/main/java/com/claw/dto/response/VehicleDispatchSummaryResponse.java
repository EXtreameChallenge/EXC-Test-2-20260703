package com.claw.dto.response;

import lombok.Data;

import java.math.BigDecimal;

@Data
public class VehicleDispatchSummaryResponse {

    private String vehicleId;
    private String vehicleName;
    private String vehicleStatus;
    private BigDecimal battery;
    private String location;
    private Long totalTasks;
    private Long completedTasks;
    private Long activeTasks;
    private Long alertCount;
}
