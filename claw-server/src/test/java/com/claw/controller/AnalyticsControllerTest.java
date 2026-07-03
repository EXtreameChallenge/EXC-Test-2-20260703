package com.claw.controller;

import com.claw.dto.response.DashboardResponse;
import com.claw.mapper.SysRoleMapper;
import com.claw.security.JwtTokenProvider;
import com.claw.common.TokenBlacklist;
import com.claw.service.AnalyticsService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import com.claw.security.WithMockUserId;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@AutoConfigureMockMvc
@WebMvcTest(AnalyticsController.class)
@WithMockUserId(userId = 1L)
class AnalyticsControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private AnalyticsService analyticsService;

    @MockBean
    private JwtTokenProvider jwtTokenProvider;

    @MockBean
    private SysRoleMapper sysRoleMapper;
    @MockBean
    private TokenBlacklist tokenBlacklist;

    @Test
    void dashboard_success() throws Exception {
        Map<String, Long> statusDist = new LinkedHashMap<>();
        statusDist.put("standby", 5L);
        statusDist.put("delivering", 3L);
        statusDist.put("charging", 2L);
        statusDist.put("fault", 1L);

        DashboardResponse response = DashboardResponse.builder()
                .totalVehicles(11)
                .todayOrders(8)
                .completionRate(85.5)
                .avgDeliveryTime(32)
                .totalEnergyConsumption(1250.5)
                .vehicleStatusDistribution(statusDist)
                .pendingTasks(2)
                .executingTasks(3)
                .completedTasks(10)
                .unconfirmedAlerts(1)
                .hourlyOrders(List.of(
                        DashboardResponse.HourlyOrder.builder().hour("08:00").count(3).build(),
                        DashboardResponse.HourlyOrder.builder().hour("10:00").count(5).build()))
                .regionDistribution(List.of(
                        DashboardResponse.RegionCount.builder().region("朝阳区").count(10).build()))
                .topVehicles(List.of(
                        DashboardResponse.TopVehicle.builder().id("V001").name("车辆1").km(new BigDecimal("5000")).build()))
                .recentTasks(List.of(
                        DashboardResponse.RecentTask.builder().id("T001").name("配送").status("completed").build()))
                .aiInsights(List.of(
                        DashboardResponse.AiInsight.builder().id(1).type("warning").title("故障预警").description("有故障车辆").build()))
                .build();

        when(analyticsService.getDashboardData()).thenReturn(response);

        mockMvc.perform(get("/api/v1/analytics/dashboard"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data.totalVehicles").value(11))
                .andExpect(jsonPath("$.data.todayOrders").value(8))
                .andExpect(jsonPath("$.data.completionRate").value(85.5))
                .andExpect(jsonPath("$.data.vehicleStatusDistribution.standby").value(5))
                .andExpect(jsonPath("$.data.hourlyOrders[0].hour").value("08:00"))
                .andExpect(jsonPath("$.data.topVehicles[0].name").value("车辆1"))
                .andExpect(jsonPath("$.data.aiInsights[0].type").value("warning"));
    }

    @Test
    void dashboard_emptyData() throws Exception {
        DashboardResponse response = DashboardResponse.builder()
                .totalVehicles(0).todayOrders(0).completionRate(0.0)
                .avgDeliveryTime(0).totalEnergyConsumption(0.0)
                .vehicleStatusDistribution(new LinkedHashMap<>())
                .pendingTasks(0).executingTasks(0).completedTasks(0)
                .unconfirmedAlerts(0).hourlyOrders(List.of())
                .regionDistribution(List.of()).topVehicles(List.of())
                .recentTasks(List.of()).aiInsights(List.of())
                .build();

        when(analyticsService.getDashboardData()).thenReturn(response);

        mockMvc.perform(get("/api/v1/analytics/dashboard"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data.totalVehicles").value(0));
    }
}
