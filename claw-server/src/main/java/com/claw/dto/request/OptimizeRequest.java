package com.claw.dto.request;

public class OptimizeRequest {
    private String targetArea = "";
    private int vehicleCount = 3;
    private String priority = "medium";

    public String getTargetArea() { return targetArea; }
    public void setTargetArea(String targetArea) { this.targetArea = targetArea; }
    public int getVehicleCount() { return vehicleCount; }
    public void setVehicleCount(int vehicleCount) { this.vehicleCount = vehicleCount; }
    public String getPriority() { return priority; }
    public void setPriority(String priority) { this.priority = priority; }
}
