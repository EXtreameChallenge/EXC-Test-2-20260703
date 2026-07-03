package com.claw.dto.request;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public class CreateRouteRequest {

    @NotBlank(message = "任务ID不能为空")
    private String taskId;

    @NotNull(message = "起点纬度不能为空")
    @DecimalMin(value = "-90", message = "起点纬度无效")
    @DecimalMax(value = "90", message = "起点纬度无效")
    private BigDecimal startLat;

    @NotNull(message = "起点经度不能为空")
    @DecimalMin(value = "-180", message = "起点经度无效")
    @DecimalMax(value = "180", message = "起点经度无效")
    private BigDecimal startLng;

    private String startName = "";

    @NotNull(message = "终点纬度不能为空")
    @DecimalMin(value = "-90", message = "终点纬度无效")
    @DecimalMax(value = "90", message = "终点纬度无效")
    private BigDecimal endLat;

    @NotNull(message = "终点经度不能为空")
    @DecimalMin(value = "-180", message = "终点经度无效")
    @DecimalMax(value = "180", message = "终点经度无效")
    private BigDecimal endLng;

    private String endName = "";

    public String getTaskId() { return taskId; }
    public void setTaskId(String taskId) { this.taskId = taskId; }
    public BigDecimal getStartLat() { return startLat; }
    public void setStartLat(BigDecimal startLat) { this.startLat = startLat; }
    public BigDecimal getStartLng() { return startLng; }
    public void setStartLng(BigDecimal startLng) { this.startLng = startLng; }
    public String getStartName() { return startName; }
    public void setStartName(String startName) { this.startName = startName; }
    public BigDecimal getEndLat() { return endLat; }
    public void setEndLat(BigDecimal endLat) { this.endLat = endLat; }
    public BigDecimal getEndLng() { return endLng; }
    public void setEndLng(BigDecimal endLng) { this.endLng = endLng; }
    public String getEndName() { return endName; }
    public void setEndName(String endName) { this.endName = endName; }
}
