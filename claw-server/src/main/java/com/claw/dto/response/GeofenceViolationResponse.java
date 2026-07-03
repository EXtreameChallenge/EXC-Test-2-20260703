package com.claw.dto.response;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class GeofenceViolationResponse {
    private String vehicleId;
    private String vehicleName;
    private Long geofenceId;
    private String geofenceName;
    private String type;
    private long timestamp;
}
