package com.claw.controller;

import com.claw.common.BusinessException;
import com.claw.common.ErrorCode;
import com.claw.dto.request.AssignVehicleRequest;
import com.claw.dto.request.UpdateStatusRequest;
import com.claw.mapper.SysRoleMapper;
import com.claw.security.JwtTokenProvider;
import com.claw.common.TokenBlacklist;
import com.claw.service.DispatchTaskService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import com.claw.security.WithMockUserId;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.doThrow;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;

@AutoConfigureMockMvc
@WebMvcTest(DispatchTaskController.class)
@WithMockUserId(userId = 1L)
class DispatchTaskControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private DispatchTaskService taskService;

    @MockBean
    private JwtTokenProvider jwtTokenProvider;

    @MockBean
    private SysRoleMapper sysRoleMapper;
    @MockBean
    private TokenBlacklist tokenBlacklist;

    @Test
    void updateStatus_success() throws Exception {
        UpdateStatusRequest req = new UpdateStatusRequest();
        req.setStatus("confirmed");
        doNothing().when(taskService).updateTaskStatus("T001", "confirmed");

        mockMvc.perform(put("/api/v1/tasks/T001/status").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200));
    }

    @Test
    void updateStatus_emptyStatus_returns400() throws Exception {
        UpdateStatusRequest req = new UpdateStatusRequest();
        req.setStatus("");

        mockMvc.perform(put("/api/v1/tasks/T001/status").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void updateStatus_invalidTransition_returnsError() throws Exception {
        UpdateStatusRequest req = new UpdateStatusRequest();
        req.setStatus("completed");

        doThrow(new BusinessException(ErrorCode.TASK_STATUS_INVALID, "不允许从pending变更为completed"))
                .when(taskService).updateTaskStatus("T001", "completed");

        mockMvc.perform(put("/api/v1/tasks/T001/status").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isConflict());
    }

    @Test
    void assignVehicle_success() throws Exception {
        AssignVehicleRequest req = new AssignVehicleRequest();
        req.setVehicleId("V001");
        doNothing().when(taskService).assignVehicle("T001", "V001");

        mockMvc.perform(post("/api/v1/tasks/T001/assign").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200));
    }

    @Test
    void assignVehicle_emptyVehicleId_returns400() throws Exception {
        AssignVehicleRequest req = new AssignVehicleRequest();
        req.setVehicleId("");

        mockMvc.perform(post("/api/v1/tasks/T001/assign").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void assignVehicle_vehicleNotFound_returnsError() throws Exception {
        AssignVehicleRequest req = new AssignVehicleRequest();
        req.setVehicleId("MISSING");

        doThrow(new BusinessException(ErrorCode.NOT_FOUND, "车辆不存在"))
                .when(taskService).assignVehicle("T001", "MISSING");

        mockMvc.perform(post("/api/v1/tasks/T001/assign").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isNotFound());
    }
}
