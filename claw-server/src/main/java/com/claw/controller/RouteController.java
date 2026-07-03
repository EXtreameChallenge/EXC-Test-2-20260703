package com.claw.controller;

import com.claw.common.Result;
import com.claw.dto.request.CreateRouteRequest;
import com.claw.dto.request.UpdateRouteProgressRequest;
import com.claw.entity.TaskRoute;
import com.claw.service.RouteService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;

@Tag(name = "路线管理")
@RestController
@RequestMapping("/api/v1/routes")
public class RouteController {
    private final RouteService routeService;

    public RouteController(RouteService routeService) {
        this.routeService = routeService;
    }

    @Operation(summary = "获取任务路线")
    @GetMapping("/task/{taskId}")
    public Result<TaskRoute> getByTask(@PathVariable String taskId) {
        return Result.success(routeService.getRouteByTaskId(taskId));
    }

    @Operation(summary = "创建路线")
    @PostMapping
    public Result<TaskRoute> create(@Valid @RequestBody CreateRouteRequest request) {
        return Result.success(routeService.createRoute(
            request.getTaskId(),
            request.getStartLat(),
            request.getStartLng(),
            request.getStartName(),
            request.getEndLat(),
            request.getEndLng(),
            request.getEndName()
        ));
    }

    @Operation(summary = "更新路线进度")
    @PutMapping("/{id}/progress")
    public Result<TaskRoute> updateProgress(@PathVariable Long id, @Valid @RequestBody UpdateRouteProgressRequest request) {
        TaskRoute route = routeService.getRouteById(id);
        if (route == null) return Result.success(null);
        TaskRoute updated = routeService.advanceProgress(route.getTaskId(), request.getProgress() - route.getProgressPct());
        return Result.success(updated);
    }
}
