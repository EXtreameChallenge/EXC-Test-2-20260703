package com.claw.controller;

import com.claw.common.BusinessException;
import com.claw.common.ErrorCode;
import com.claw.dto.response.EnergyOptimizationResponse;
import com.claw.entity.ChargingStation;
import com.claw.mapper.SysRoleMapper;
import com.claw.security.JwtTokenProvider;
import com.claw.common.TokenBlacklist;
import com.claw.service.EnergyService;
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
import java.util.List;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;

@AutoConfigureMockMvc
@WebMvcTest(EnergyController.class)
@WithMockUserId(userId = 1L)
class EnergyControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private EnergyService energyService;

    @MockBean
    private JwtTokenProvider jwtTokenProvider;

    @MockBean
    private SysRoleMapper sysRoleMapper;
    @MockBean
    private TokenBlacklist tokenBlacklist;

    @Test
    void listStations_success() throws Exception {
        ChargingStation station = new ChargingStation();
        station.setId(1L);
        station.setName("充电站A");
        station.setTotalSlots(10);
        station.setAvailableSlots(5);

        when(energyService.listStations()).thenReturn(List.of(station));

        mockMvc.perform(get("/api/v1/energy/charging-stations"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data[0].name").value("充电站A"));
    }

    @Test
    void getStation_success() throws Exception {
        ChargingStation station = new ChargingStation();
        station.setId(1L);
        station.setName("充电站A");

        when(energyService.getStation(1L)).thenReturn(station);

        mockMvc.perform(get("/api/v1/energy/charging-stations/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name").value("充电站A"));
    }

    @Test
    void getStation_notFound() throws Exception {
        when(energyService.getStation(99L))
                .thenThrow(new BusinessException(ErrorCode.NOT_FOUND, "充电站不存在"));

        mockMvc.perform(get("/api/v1/energy/charging-stations/99"))
                .andExpect(status().isNotFound());
    }

    @Test
    void createStation_success() throws Exception {
        ChargingStation station = new ChargingStation();
        station.setName("新充电站");
        station.setTotalSlots(20);

        ChargingStation created = new ChargingStation();
        created.setId(2L);
        created.setName("新充电站");
        when(energyService.createStation(any(ChargingStation.class))).thenReturn(created);

        mockMvc.perform(post("/api/v1/energy/charging-stations").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(station)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value(2));
    }

    @Test
    void updateStation_success() throws Exception {
        ChargingStation station = new ChargingStation();
        station.setName("更新充电站");

        ChargingStation updated = new ChargingStation();
        updated.setId(1L);
        updated.setName("更新充电站");
        when(energyService.updateStation(eq(1L), any(ChargingStation.class))).thenReturn(updated);

        mockMvc.perform(put("/api/v1/energy/charging-stations/1").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(station)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name").value("更新充电站"));
    }

    @Test
    void deleteStation_success() throws Exception {
        doNothing().when(energyService).deleteStation(1L);

        mockMvc.perform(delete("/api/v1/energy/charging-stations/1").with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200));
    }

    @Test
    void optimize_success() throws Exception {
        EnergyOptimizationResponse.ChargingRecommendation rec = EnergyOptimizationResponse.ChargingRecommendation.builder()
                .vehicleId("V001").vehicleName("车辆1").battery(new BigDecimal("10"))
                .stationId(1L).stationName("充电站A").availableSlots(3).urgency("urgent")
                .build();

        EnergyOptimizationResponse response = EnergyOptimizationResponse.builder()
                .totalVehicles(10).lowBatteryCount(2).chargingCount(3)
                .needChargingCount(1).avgBattery(65.5).totalChargingSlots(20)
                .availableSlots(8).queueCount(0).utilizationRate(60.0)
                .recommendations(List.of(rec))
                .build();

        when(energyService.getOptimization()).thenReturn(response);

        mockMvc.perform(get("/api/v1/energy/optimize"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data.totalVehicles").value(10))
                .andExpect(jsonPath("$.data.recommendations[0].urgency").value("urgent"));
    }
}
