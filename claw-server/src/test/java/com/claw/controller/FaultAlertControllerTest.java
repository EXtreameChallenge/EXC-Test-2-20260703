package com.claw.controller;

import com.claw.common.BusinessException;
import com.claw.common.ErrorCode;
import com.claw.common.PageResult;
import com.claw.entity.FaultAlert;
import com.claw.mapper.SysRoleMapper;
import com.claw.security.JwtTokenProvider;
import com.claw.common.TokenBlacklist;
import com.claw.service.FaultAlertService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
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
@WebMvcTest(FaultAlertController.class)
@WithMockUserId(userId = 1L)
class FaultAlertControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private FaultAlertService alertService;

    @MockBean
    private JwtTokenProvider jwtTokenProvider;

    @MockBean
    private SysRoleMapper sysRoleMapper;
    @MockBean
    private TokenBlacklist tokenBlacklist;

    @Test
    void list_success() throws Exception {
        FaultAlert alert = new FaultAlert();
        alert.setId("A001");
        alert.setLevel("critical");
        alert.setStatus("unconfirmed");

        PageResult<FaultAlert> page = new PageResult<>(List.of(alert), 1, 1, 10);
        when(alertService.listAlerts(1, 10, null, null)).thenReturn(page);

        mockMvc.perform(get("/api/v1/alerts")
                        .param("page", "1")
                        .param("size", "10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data.list[0].id").value("A001"));
    }

    @Test
    void get_found() throws Exception {
        FaultAlert alert = new FaultAlert();
        alert.setId("A001");
        alert.setLevel("critical");
        when(alertService.getAlert("A001")).thenReturn(alert);

        mockMvc.perform(get("/api/v1/alerts/A001"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value("A001"));
    }

    @Test
    void get_notFound() throws Exception {
        when(alertService.getAlert("MISSING"))
                .thenThrow(new BusinessException(ErrorCode.NOT_FOUND, "告警不存在"));

        mockMvc.perform(get("/api/v1/alerts/MISSING"))
                .andExpect(status().isNotFound());
    }

    @Test
    void confirm_success() throws Exception {
        doNothing().when(alertService).confirmAlert(eq("A001"), anyLong());

        mockMvc.perform(put("/api/v1/alerts/A001/confirm").with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200));
    }

    @Test
    void resolve_success() throws Exception {
        doNothing().when(alertService).resolveAlert("A001");

        mockMvc.perform(put("/api/v1/alerts/A001/resolve").with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200));
    }

    @Test
    void readAll_success() throws Exception {
        doNothing().when(alertService).readAll();

        mockMvc.perform(put("/api/v1/alerts/read-all").with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200));
    }
}
