package com.claw.dto.request;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import java.util.List;

public class ExecutePlanRequest {
    @NotBlank(message = "计划ID不能为空")
    private String planId;

    @NotBlank(message = "目标区域不能为空")
    private String targetArea;

    private String priority = "medium";

    @NotEmpty(message = "车辆列表不能为空")
    @Valid
    private List<VehicleAssignment> vehicles;

    public String getPlanId() { return planId; }
    public void setPlanId(String planId) { this.planId = planId; }
    public String getTargetArea() { return targetArea; }
    public void setTargetArea(String targetArea) { this.targetArea = targetArea; }
    public String getPriority() { return priority; }
    public void setPriority(String priority) { this.priority = priority; }
    public List<VehicleAssignment> getVehicles() { return vehicles; }
    public void setVehicles(List<VehicleAssignment> vehicles) { this.vehicles = vehicles; }

    public static class VehicleAssignment {
        @NotBlank(message = "车辆ID不能为空")
        private String vehicleId;

        public String getVehicleId() { return vehicleId; }
        public void setVehicleId(String vehicleId) { this.vehicleId = vehicleId; }
    }
}
