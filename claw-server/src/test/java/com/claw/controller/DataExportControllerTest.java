package com.claw.controller;

import com.claw.mapper.SysRoleMapper;
import com.claw.security.JwtTokenProvider;
import com.claw.common.TokenBlacklist;
import com.claw.service.DataExportService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import com.claw.security.WithMockUserId;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@AutoConfigureMockMvc
@WebMvcTest(DataExportController.class)
@WithMockUserId(userId = 1L)
class DataExportControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private DataExportService exportService;

    @MockBean
    private JwtTokenProvider jwtTokenProvider;

    @MockBean
    private SysRoleMapper sysRoleMapper;
    @MockBean
    private TokenBlacklist tokenBlacklist;

    @Test
    void exportVehicles_success() throws Exception {
        when(exportService.exportVehiclesCsv()).thenReturn("id,name\nV001,车辆1".getBytes());

        mockMvc.perform(get("/api/v1/export/vehicles"))
                .andExpect(status().isOk())
                .andExpect(header().exists("Content-Disposition"));
    }

    @Test
    void exportTasks_success() throws Exception {
        when(exportService.exportTasksCsv()).thenReturn("id,name\nT001,任务1".getBytes());

        mockMvc.perform(get("/api/v1/export/tasks"))
                .andExpect(status().isOk())
                .andExpect(header().exists("Content-Disposition"));
    }

    @Test
    void exportAlerts_success() throws Exception {
        when(exportService.exportAlertsCsv()).thenReturn("id,level\nA001,critical".getBytes());

        mockMvc.perform(get("/api/v1/export/alerts"))
                .andExpect(status().isOk())
                .andExpect(header().exists("Content-Disposition"));
    }

    @Test
    void exportWorkOrders_success() throws Exception {
        when(exportService.exportWorkOrdersCsv()).thenReturn("id,title\nWO001,维修".getBytes());

        mockMvc.perform(get("/api/v1/export/work-orders"))
                .andExpect(status().isOk())
                .andExpect(header().exists("Content-Disposition"));
    }

    @Test
    void exportPredictions_success() throws Exception {
        when(exportService.exportPredictionsCsv()).thenReturn("id,component\nP001,battery".getBytes());

        mockMvc.perform(get("/api/v1/export/predictions"))
                .andExpect(status().isOk())
                .andExpect(header().exists("Content-Disposition"));
    }

    @Test
    void exportAll_success() throws Exception {
        when(exportService.exportAllAsZip()).thenReturn(new byte[]{0x50, 0x4B});

        mockMvc.perform(get("/api/v1/export/all"))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", "attachment; filename=claw_data_export.zip"));
    }
}
