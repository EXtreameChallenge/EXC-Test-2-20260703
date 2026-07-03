package com.claw.controller;

import com.claw.dto.response.MaintenanceOverviewResponse;
import com.claw.entity.MaintenancePrediction;
import com.claw.mapper.SysRoleMapper;
import com.claw.security.JwtTokenProvider;
import com.claw.common.TokenBlacklist;
import com.claw.service.MaintenancePredictionService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import com.claw.security.WithMockUserId;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;

@AutoConfigureMockMvc
@WebMvcTest(MaintenancePredictionController.class)
@WithMockUserId(userId = 1L)
class MaintenancePredictionControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private MaintenancePredictionService predictionService;

    @MockBean
    private JwtTokenProvider jwtTokenProvider;

    @MockBean
    private SysRoleMapper sysRoleMapper;
    @MockBean
    private TokenBlacklist tokenBlacklist;

    @Test
    void overview_success() throws Exception {
        MaintenanceOverviewResponse.UrgentItem urgentItem = MaintenanceOverviewResponse.UrgentItem.builder()
                .id(1L).vehicleId("V001").component("battery")
                .healthScore(new BigDecimal("35")).predictedFailureDate(LocalDate.now().plusDays(3))
                .recommendation("电池严重衰减，建议立即更换").status("critical")
                .build();

        MaintenanceOverviewResponse response = MaintenanceOverviewResponse.builder()
                .totalPredictions(20).criticalCount(2).warningCount(3)
                .normalCount(15).avgHealthScore(72.5)
                .urgentItems(List.of(urgentItem))
                .build();

        when(predictionService.getOverview()).thenReturn(response);

        mockMvc.perform(get("/api/v1/maintenance/prediction/overview"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data.totalPredictions").value(20))
                .andExpect(jsonPath("$.data.criticalCount").value(2))
                .andExpect(jsonPath("$.data.urgentItems[0].component").value("battery"));
    }

    @Test
    void list_success() throws Exception {
        MaintenancePrediction pred = new MaintenancePrediction();
        pred.setId(1L);
        pred.setVehicleId("V001");
        pred.setComponent("battery");
        pred.setHealthScore(new BigDecimal("85"));

        when(predictionService.listPredictions(null, null)).thenReturn(List.of(pred));

        mockMvc.perform(get("/api/v1/maintenance/prediction"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data[0].component").value("battery"));
    }

    @Test
    void list_withFilters() throws Exception {
        when(predictionService.listPredictions("critical", "V001")).thenReturn(List.of());

        mockMvc.perform(get("/api/v1/maintenance/prediction")
                        .param("status", "critical")
                        .param("vehicleId", "V001"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data").isEmpty());
    }

    @Test
    void vehiclePredictions_success() throws Exception {
        MaintenancePrediction pred = new MaintenancePrediction();
        pred.setId(1L);
        pred.setComponent("motor");
        pred.setHealthScore(new BigDecimal("90"));

        when(predictionService.getVehiclePredictions("V001")).thenReturn(List.of(pred));

        mockMvc.perform(get("/api/v1/maintenance/prediction/vehicles/V001"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].component").value("motor"));
    }

    @Test
    void refresh_success() throws Exception {
        doNothing().when(predictionService).refreshPredictions();

        mockMvc.perform(post("/api/v1/maintenance/prediction/refresh").with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200));
    }
}
