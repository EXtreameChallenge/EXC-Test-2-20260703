package com.claw.controller;

import com.claw.common.BusinessException;
import com.claw.common.ErrorCode;
import com.claw.common.PageResult;
import com.claw.entity.WorkOrder;
import com.claw.mapper.SysRoleMapper;
import com.claw.security.JwtTokenProvider;
import com.claw.common.TokenBlacklist;
import com.claw.service.WorkOrderService;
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
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;

@AutoConfigureMockMvc
@WebMvcTest(WorkOrderController.class)
@WithMockUserId(userId = 1L)
class WorkOrderControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private WorkOrderService orderService;

    @MockBean
    private JwtTokenProvider jwtTokenProvider;

    @MockBean
    private SysRoleMapper sysRoleMapper;
    @MockBean
    private TokenBlacklist tokenBlacklist;

    @Test
    void list_success() throws Exception {
        WorkOrder order = new WorkOrder();
        order.setId("WO001");
        order.setTitle("维修工单");
        order.setStatus("pending");

        PageResult<WorkOrder> page = new PageResult<>(List.of(order), 1, 1, 10);
        when(orderService.listOrders(1, 10, null, null)).thenReturn(page);

        mockMvc.perform(get("/api/v1/work-orders")
                        .param("page", "1")
                        .param("size", "10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data.list[0].id").value("WO001"));
    }

    @Test
    void create_success() throws Exception {
        WorkOrder order = new WorkOrder();
        order.setId("WO002");
        order.setTitle("新工单");
        order.setDescription("测试描述");

        WorkOrder created = new WorkOrder();
        created.setId("WO002");
        created.setTitle("新工单");
        when(orderService.createOrder(any(WorkOrder.class))).thenReturn(created);

        mockMvc.perform(post("/api/v1/work-orders").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(order)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value("WO002"));
    }

    @Test
    void startProcessing_success() throws Exception {
        doNothing().when(orderService).startProcessing(eq("WO001"), anyLong());

        mockMvc.perform(put("/api/v1/work-orders/WO001/start").with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200));
    }

    @Test
    void complete_success() throws Exception {
        doNothing().when(orderService).completeOrder("WO001");

        mockMvc.perform(put("/api/v1/work-orders/WO001/complete").with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200));
    }

    @Test
    void complete_alreadyCompleted_returnsError() throws Exception {
        doThrow(new BusinessException(ErrorCode.TASK_STATUS_INVALID, "工单已完成"))
                .when(orderService).completeOrder("WO001");

        mockMvc.perform(put("/api/v1/work-orders/WO001/complete").with(csrf()))
                .andExpect(status().isConflict());
    }
}
