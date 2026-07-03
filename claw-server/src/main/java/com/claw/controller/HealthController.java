package com.claw.controller;

import com.claw.common.Result;
import com.claw.dto.response.HealthResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name = "健康检查")
@RestController
public class HealthController {

    @Operation(summary = "服务健康状态")
    @GetMapping(value = {"/api/health"})
    public Result<HealthResponse> health() {
        return Result.success(HealthResponse.builder()
                .status("ok")
                .service("claw-server")
                .timestamp(System.currentTimeMillis())
                .build());
    }
}
