package com.claw.controller;

import com.claw.dto.response.UnreadCountResponse;
import com.claw.entity.CollaborationEvent;
import com.claw.mapper.SysRoleMapper;
import com.claw.security.JwtTokenProvider;
import com.claw.common.TokenBlacklist;
import com.claw.service.CollaborationService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import com.claw.security.WithMockUserId;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.doNothing;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;

@AutoConfigureMockMvc
@WebMvcTest(CollaborationController.class)
@WithMockUserId(userId = 1L)
class CollaborationControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private CollaborationService collaborationService;

    @MockBean
    private JwtTokenProvider jwtTokenProvider;

    @MockBean
    private SysRoleMapper sysRoleMapper;
    @MockBean
    private TokenBlacklist tokenBlacklist;

    @Test
    void sendEvent_success() throws Exception {
        CollaborationEvent event = new CollaborationEvent();
        event.setId(1L);
        event.setEventType("vehicle_update");
        event.setCreatedAt(LocalDateTime.now());

        when(collaborationService.sendEvent(anyLong(), eq("vehicle_update"), any(), any(), any()))
                .thenReturn(event);

        mockMvc.perform(post("/api/v1/collab/events").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"eventType\":\"vehicle_update\",\"sourceDevice\":\"pc\",\"payload\":{\"key\":\"value\"}}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data.id").value(1));
    }

    @Test
    void pendingEvents_success() throws Exception {
        CollaborationEvent event = new CollaborationEvent();
        event.setId(1L);
        event.setEventType("task_assign");

        when(collaborationService.getPendingEvents(anyLong())).thenReturn(List.of(event));

        mockMvc.perform(get("/api/v1/collab/events/pending"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data[0].eventType").value("task_assign"));
    }

    @Test
    void markRead_success() throws Exception {
        doNothing().when(collaborationService).markAsRead(eq(1L), anyLong());

        mockMvc.perform(put("/api/v1/collab/events/1/read").with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200));
    }

    @Test
    void markAllRead_success() throws Exception {
        doNothing().when(collaborationService).markAllAsRead(anyLong());

        mockMvc.perform(put("/api/v1/collab/events/read-all").with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200));
    }

    @Test
    void unreadCount_success() throws Exception {
        when(collaborationService.getUnreadCount(anyLong())).thenReturn(5L);

        mockMvc.perform(get("/api/v1/collab/events/unread-count"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data.count").value(5));
    }
}
