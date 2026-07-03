package com.claw.controller;

import com.claw.dto.request.ChatRequest;
import com.claw.dto.response.ChatResponse;
import com.claw.entity.AiConversation;
import com.claw.entity.AiMessage;
import com.claw.mapper.SysRoleMapper;
import com.claw.security.JwtTokenProvider;
import com.claw.common.TokenBlacklist;
import com.claw.service.AiChatService;
import com.claw.service.RateLimitService;
import com.claw.service.VoiceService;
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
@WebMvcTest(AiChatController.class)
@WithMockUserId(userId = 1L)
class AiChatControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockBean
    private AiChatService chatService;

    @MockBean
    private VoiceService voiceService;

    @MockBean
    private RateLimitService rateLimitService;

    @MockBean
    private JwtTokenProvider jwtTokenProvider;

    @MockBean
    private SysRoleMapper sysRoleMapper;
    @MockBean
    private TokenBlacklist tokenBlacklist;

    @Test
    void chat_success() throws Exception {
        ChatRequest request = new ChatRequest();
        request.setMessage("查看车队状态");

        when(rateLimitService.isAiChatRateLimited(anyLong())).thenReturn(false);
        when(chatService.chat(anyLong(), eq("查看车队状态"), isNull()))
                .thenReturn(ChatResponse.builder().conversationId(1L).reply("当前车队状态正常").build());

        mockMvc.perform(post("/api/v1/ai/chat").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200))
                .andExpect(jsonPath("$.data.reply").value("当前车队状态正常"));
    }

    @Test
    void chat_rateLimited() throws Exception {
        ChatRequest request = new ChatRequest();
        request.setMessage("测试");

        when(rateLimitService.isAiChatRateLimited(anyLong())).thenReturn(true);

        mockMvc.perform(post("/api/v1/ai/chat").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(429));
    }

    @Test
    void chat_emptyMessage_returns400() throws Exception {
        ChatRequest request = new ChatRequest();
        request.setMessage("");

        mockMvc.perform(post("/api/v1/ai/chat").with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest());
    }

    @Test
    void conversations_success() throws Exception {
        AiConversation conv = new AiConversation();
        conv.setId(1L);
        conv.setTitle("测试对话");
        conv.setCreatedAt(LocalDateTime.now());

        when(chatService.getConversations(anyLong())).thenReturn(List.of(conv));

        mockMvc.perform(get("/api/v1/ai/conversations"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].title").value("测试对话"));
    }

    @Test
    void messages_success() throws Exception {
        AiMessage msg = new AiMessage();
        msg.setId(1L);
        msg.setRole("user");
        msg.setContent("你好");

        when(chatService.getMessages(1L, 1L)).thenReturn(List.of(msg));

        mockMvc.perform(get("/api/v1/ai/conversations/1/messages"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].content").value("你好"));
    }

    @Test
    void deleteConversation_success() throws Exception {
        doNothing().when(chatService).deleteConversation(1L, 1L);

        mockMvc.perform(delete("/api/v1/ai/conversations/1").with(csrf()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.code").value(200));
    }
}
