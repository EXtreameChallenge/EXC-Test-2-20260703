package com.claw.controller;

import com.claw.common.BusinessException;
import com.claw.common.ErrorCode;
import com.claw.common.PageResult;
import com.claw.dto.request.UpdateStatusRequest;
import com.claw.dto.response.VehicleDispatchSummaryResponse;
import com.claw.entity.Vehicle;
import com.claw.mapper.SysRoleMapper;
import com.claw.security.JwtTokenProvider;
import com.claw.common.TokenBlacklist;
import com.claw.service.VehicleService;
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
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;

@AutoConfigureMockMvc
@WebMvcTest(VehicleController.class)
@WithMockUserId(userId = 1L)
class VehicleControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private VehicleService vehicleService;

    @MockBean
    private JwtTokenProvider jwtTokenProvider;

    @MockBean
    private SysRoleMapper sysRoleMapper;
    @MockBean
    private TokenBlacklist tokenBlacklist;

    @Test
    void list_paged() throws Exception {
        Vehicle v = new Vehicle();
        v.setId("V001");
        v.setName("测试车辆");
        v.setStatus("standby");

        PageResult<Vehicle> page = new PageResult<>(List.of(v), 1, 1, 10);
        when(vehicleService.listVehicles(1, 10, null, null, null)).thenReturn(page);

        mockMvc.perform(get("/api/v1/vehicles")
                        .param("page", "1")
                        .param("size", "10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data.list[0].id").value("V001"));
    }

    @Test
    void get_found() throws Exception {
        Vehicle v = new Vehicle();
        v.setId("V001");
        v.setName("测试车辆");
        when(vehicleService.getVehicle("V001")).thenReturn(v);

        mockMvc.perform(get("/api/v1/vehicles/V001"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value("V001"));
    }

    @Test
    void get_notFound() throws Exception {
        when(vehicleService.getVehicle("MISSING"))
                .thenThrow(new BusinessException(ErrorCode.NOT_FOUND, "车辆不存在"));

        mockMvc.perform(get("/api/v1/vehicles/MISSING"))
                .andExpect(status().isNotFound());
    }

    @Test
    void create_success() throws Exception {
        Vehicle v = new Vehicle();
        v.setId("V002");
        v.setName("新车");
        v.setModel("Model X");
        v.setType("delivery");
        when(vehicleService.createVehicle(any(Vehicle.class))).thenReturn(v);

        mockMvc.perform(post("/api/v1/vehicles").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(v)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value("V002"));
    }

    @Test
    void updateStatus_success() throws Exception {
        UpdateStatusRequest req = new UpdateStatusRequest();
        req.setStatus("charging");
        doNothing().when(vehicleService).updateVehicleStatus("V001", "charging");

        mockMvc.perform(put("/api/v1/vehicles/V001/status").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200));
    }

    @Test
    void updateStatus_emptyStatus_returns400() throws Exception {
        UpdateStatusRequest req = new UpdateStatusRequest();
        req.setStatus("");

        mockMvc.perform(put("/api/v1/vehicles/V001/status").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void delete_success() throws Exception {
        doNothing().when(vehicleService).deleteVehicle("V001");

        mockMvc.perform(delete("/api/v1/vehicles/V001").with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200));
    }

    @Test
    void delete_delivering_returnsError() throws Exception {
        doThrow(new BusinessException(ErrorCode.VEHICLE_IN_DELIVERY))
                .when(vehicleService).deleteVehicle("V001");

        mockMvc.perform(delete("/api/v1/vehicles/V001").with(csrf()))
                .andExpect(status().isConflict());
    }

    @Test
    void dispatchSummary_success() throws Exception {
        VehicleDispatchSummaryResponse summary = new VehicleDispatchSummaryResponse();
        summary.setVehicleId("V001");
        summary.setVehicleName("测试车");
        summary.setVehicleStatus("standby");
        summary.setBattery(new BigDecimal("85.5"));
        summary.setTotalTasks(10L);
        summary.setCompletedTasks(8L);
        summary.setActiveTasks(1L);
        summary.setAlertCount(0L);

        when(vehicleService.getVehicleDispatchSummary()).thenReturn(List.of(summary));

        mockMvc.perform(get("/api/v1/vehicles/dispatch-summary"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data[0].vehicleId").value("V001"))
                .andExpect(jsonPath("$.data[0].totalTasks").value(10));
    }
}
