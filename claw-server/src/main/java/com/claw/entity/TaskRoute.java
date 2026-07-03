package com.claw.entity;

import com.baomidou.mybatisplus.annotation.FieldFill;
import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@TableName(value = "task_route")
public class TaskRoute {
    @TableId(type = IdType.AUTO)
    private Long id;
    private String taskId;
    private BigDecimal startLat;
    private BigDecimal startLng;
    private String startName;
    private BigDecimal endLat;
    private BigDecimal endLng;
    private String endName;
    private String waypoints;
    private Integer totalDistanceM;
    private Integer estimatedDurationS;
    private Integer progressPct;
    private BigDecimal currentLat;
    private BigDecimal currentLng;
    private String status;
    @TableField(fill = FieldFill.INSERT)
    private LocalDateTime createdAt;
    @TableField(fill = FieldFill.INSERT_UPDATE)
    private LocalDateTime updatedAt;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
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
    public String getWaypoints() { return waypoints; }
    public void setWaypoints(String waypoints) { this.waypoints = waypoints; }
    public Integer getTotalDistanceM() { return totalDistanceM; }
    public void setTotalDistanceM(Integer totalDistanceM) { this.totalDistanceM = totalDistanceM; }
    public Integer getEstimatedDurationS() { return estimatedDurationS; }
    public void setEstimatedDurationS(Integer estimatedDurationS) { this.estimatedDurationS = estimatedDurationS; }
    public Integer getProgressPct() { return progressPct; }
    public void setProgressPct(Integer progressPct) { this.progressPct = progressPct; }
    public BigDecimal getCurrentLat() { return currentLat; }
    public void setCurrentLat(BigDecimal currentLat) { this.currentLat = currentLat; }
    public BigDecimal getCurrentLng() { return currentLng; }
    public void setCurrentLng(BigDecimal currentLng) { this.currentLng = currentLng; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(LocalDateTime updatedAt) { this.updatedAt = updatedAt; }
}
