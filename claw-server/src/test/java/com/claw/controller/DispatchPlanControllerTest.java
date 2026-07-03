package com.claw.controller;

import com.claw.dto.response.OptimizeResponse;
import com.claw.entity.DispatchTask;
import com.claw.mapper.SysRoleMapper;
import com.claw.security.JwtTokenProvider;
import com.claw.common.TokenBlacklist;
import com.claw.service.DispatchPlanService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import com.claw.security.WithMockUserId;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.Date;
import java.util.List;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;

@AutoConfigureMockMvc
@WebMvcTest(DispatchPlanController.class)
@WithMockUserId(userId = 1L)
class DispatchPlanControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private DispatchPlanService dispatchPlanService;

    @MockBean
    private JwtTokenProvider jwtTokenProvider;

    @MockBean
    private SysRoleMapper sysRoleMapper;
    @MockBean
    private TokenBlacklist tokenBlacklist;

    @Test
    void optimize_success() throws Exception {
        OptimizeResponse.VehicleInfo vehicleInfo = OptimizeResponse.VehicleInfo.builder()
                .vehicleId("V001").name("车辆1").battery(new BigDecimal("90"))
                .location("仓库A").mileage(new BigDecimal("5000"))
                .build();

        OptimizeResponse response = OptimizeResponse.builder()
                .planId("DP-12345").targetArea("朝阳区").priority("high")
                .vehicles(List.of(vehicleInfo)).vehicleCount(1)
                .optimizationScore(0.85).estimatedDuration(30)
                .createdAt(new Date())
                .build();

        when(dispatchPlanService.optimize(eq("朝阳区"), eq(3), eq("high"), anyLong()))
                .thenReturn(response);

        mockMvc.perform(post("/api/v1/dispatch/plan/optimize").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"targetArea\":\"朝阳区\",\"vehicleCount\":3,\"priority\":\"high\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data.planId").value("DP-12345"))
                .andExpect(jsonPath("$.data.optimizationScore").value(0.85));
    }

    @Test
    void execute_success() throws Exception {
        DispatchTask task = new DispatchTask();
        task.setId("T-DP123-V001");
        task.setName("朝阳区 协同配送");
        task.setStatus("confirmed");

        when(dispatchPlanService.executePlan(any(), anyLong())).thenReturn(List.of(task));

        mockMvc.perform(post("/api/v1/dispatch/plan/execute").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"planId\":\"DP-12345\",\"targetArea\":\"朝阳区\",\"priority\":\"high\",\"vehicles\":[{\"vehicleId\":\"V001\"}]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data[0].id").value("T-DP123-V001"));
    }
}
