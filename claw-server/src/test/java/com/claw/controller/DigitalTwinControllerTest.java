package com.claw.controller;

import com.claw.dto.response.RealtimePositionResponse;
import com.claw.entity.VehicleTrack;
import com.claw.mapper.SysRoleMapper;
import com.claw.security.JwtTokenProvider;
import com.claw.common.TokenBlacklist;
import com.claw.service.DigitalTwinService;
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
import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;

@AutoConfigureMockMvc
@WebMvcTest(DigitalTwinController.class)
@WithMockUserId(userId = 1L)
class DigitalTwinControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private DigitalTwinService twinService;

    @MockBean
    private JwtTokenProvider jwtTokenProvider;

    @MockBean
    private SysRoleMapper sysRoleMapper;
    @MockBean
    private TokenBlacklist tokenBlacklist;

    @Test
    void realtime_success() throws Exception {
        RealtimePositionResponse pos = RealtimePositionResponse.builder()
                .vehicleId("V001").name("车辆1").status("standby")
                .battery(new BigDecimal("85")).latitude(new BigDecimal("31.2304"))
                .longitude(new BigDecimal("121.4737")).heading(0)
                .speed(BigDecimal.ZERO).lastUpdate(LocalDateTime.now())
                .build();

        when(twinService.getRealtimePositions()).thenReturn(List.of(pos));

        mockMvc.perform(get("/api/v1/twin/vehicles/realtime"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data[0].vehicleId").value("V001"))
                .andExpect(jsonPath("$.data[0].status").value("standby"));
    }

    @Test
    void realtime_empty() throws Exception {
        when(twinService.getRealtimePositions()).thenReturn(List.of());

        mockMvc.perform(get("/api/v1/twin/vehicles/realtime"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data").isEmpty());
    }

    @Test
    void track_success() throws Exception {
        VehicleTrack track = new VehicleTrack();
        track.setId(1L);
        track.setVehicleId("V001");
        track.setLatitude(new BigDecimal("31.23"));
        track.setLongitude(new BigDecimal("121.47"));

        when(twinService.getVehicleTrack("V001", 24)).thenReturn(List.of(track));

        mockMvc.perform(get("/api/v1/twin/vehicles/V001/track"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].vehicleId").value("V001"));
    }

    @Test
    void telemetry_success() throws Exception {
        doNothing().when(twinService).recordTelemetry(eq("V001"), any(), any(), any(), any());

        mockMvc.perform(post("/api/v1/twin/vehicles/V001/telemetry").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"latitude\":31.23,\"longitude\":121.47,\"battery\":85.0,\"speed\":30.0}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200));
    }
}
