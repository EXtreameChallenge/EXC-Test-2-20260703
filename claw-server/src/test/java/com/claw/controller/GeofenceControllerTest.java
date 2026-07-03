package com.claw.controller;

import com.claw.common.BusinessException;
import com.claw.common.ErrorCode;
import com.claw.dto.response.GeofenceViolationResponse;
import com.claw.entity.Geofence;
import com.claw.mapper.SysRoleMapper;
import com.claw.security.JwtTokenProvider;
import com.claw.common.TokenBlacklist;
import com.claw.service.GeofenceService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import com.claw.security.WithMockUserId;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;

@AutoConfigureMockMvc
@WebMvcTest(GeofenceController.class)
@WithMockUserId(userId = 1L)
class GeofenceControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private GeofenceService geofenceService;

    @MockBean
    private JwtTokenProvider jwtTokenProvider;

    @MockBean
    private SysRoleMapper sysRoleMapper;
    @MockBean
    private TokenBlacklist tokenBlacklist;

    @Test
    void list_success() throws Exception {
        Geofence fence = new Geofence();
        fence.setId(1L);
        fence.setName("园区围栏");
        fence.setType("allowed");

        when(geofenceService.listGeofences()).thenReturn(List.of(fence));

        mockMvc.perform(get("/api/v1/geofences"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data[0].name").value("园区围栏"));
    }

    @Test
    void get_found() throws Exception {
        Geofence fence = new Geofence();
        fence.setId(1L);
        fence.setName("园区围栏");
        when(geofenceService.getGeofence(1L)).thenReturn(fence);

        mockMvc.perform(get("/api/v1/geofences/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name").value("园区围栏"));
    }

    @Test
    void get_notFound() throws Exception {
        when(geofenceService.getGeofence(99L))
                .thenThrow(new BusinessException(ErrorCode.NOT_FOUND, "围栏不存在"));

        mockMvc.perform(get("/api/v1/geofences/99"))
                .andExpect(status().isNotFound());
    }

    @Test
    void create_success() throws Exception {
        Geofence fence = new Geofence();
        fence.setName("新围栏");
        fence.setType("allowed");

        Geofence created = new Geofence();
        created.setId(2L);
        created.setName("新围栏");
        when(geofenceService.createGeofence(any(Geofence.class))).thenReturn(created);

        mockMvc.perform(post("/api/v1/geofences").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(fence)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value(2));
    }

    @Test
    void delete_success() throws Exception {
        doNothing().when(geofenceService).deleteGeofence(1L);

        mockMvc.perform(delete("/api/v1/geofences/1").with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200));
    }

    @Test
    void checkViolations_success() throws Exception {
        GeofenceViolationResponse violation = GeofenceViolationResponse.builder()
                .vehicleId("V001").vehicleName("车辆1")
                .geofenceId(1L).geofenceName("禁区")
                .type("enter_forbidden").timestamp(System.currentTimeMillis())
                .build();

        when(geofenceService.checkViolations()).thenReturn(List.of(violation));

        mockMvc.perform(get("/api/v1/geofences/violations"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data[0].type").value("enter_forbidden"));
    }

    @Test
    void checkViolations_empty() throws Exception {
        when(geofenceService.checkViolations()).thenReturn(List.of());

        mockMvc.perform(get("/api/v1/geofences/violations"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data").isEmpty());
    }
}
