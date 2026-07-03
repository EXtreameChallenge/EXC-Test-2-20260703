package com.claw.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

@Data
public class AssignVehicleRequest {

    @NotBlank(message = "车辆ID不能为空")
    @Size(max = 50, message = "车辆ID长度不能超过50")
    private String vehicleId;
}
