package com.claw.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.claw.common.BusinessException;
import com.claw.common.ErrorCode;
import com.claw.entity.AiConversation;
import com.claw.entity.FaultAlert;
import com.claw.entity.AiMessage;
import com.claw.entity.Vehicle;
import com.claw.mapper.AiConversationMapper;
import com.claw.mapper.AiMessageMapper;
import com.claw.mapper.FaultAlertMapper;
import com.claw.mapper.VehicleMapper;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.claw.dto.response.ChatResponse;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

@Service
public class AiChatService {
    private final AiConversationMapper conversationMapper;
    private final AiMessageMapper messageMapper;
    private final VehicleMapper vehicleMapper;
    private final FaultAlertMapper faultAlertMapper;
    private final ObjectMapper objectMapper;
    @Value(value="${glm.api-key}")
    private String apiKey;
    @Value(value="${glm.api-url}")
    private String apiUrl;
    @Value(value="${glm.model}")
    private String model;
    @Value(value="${glm.timeout:10000}")
    private int timeout;
    @Value(value="${glm.max-retries:3}")
    private int maxRetries;
    private final RestTemplate restTemplate;

    public AiChatService(AiConversationMapper conversationMapper, AiMessageMapper messageMapper, VehicleMapper vehicleMapper, FaultAlertMapper faultAlertMapper, ObjectMapper objectMapper,
                         @Value(value="${glm.timeout:10000}") int glmTimeout) {
        this.conversationMapper = conversationMapper;
        this.messageMapper = messageMapper;
        this.vehicleMapper = vehicleMapper;
        this.faultAlertMapper = faultAlertMapper;
        this.objectMapper = objectMapper;
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(glmTimeout);
        factory.setReadTimeout(glmTimeout * 3);
        this.restTemplate = new RestTemplate(factory);
    }

    @Transactional
    public ChatResponse chat(Long userId, String message, Long conversationId) {
        if (conversationId == null) {
            AiConversation conv = new AiConversation();
            conv.setUserId(userId);
            conv.setTitle(message.length() > 20 ? message.substring(0, 20) : message);
            this.conversationMapper.insert(conv);
            conversationId = conv.getId();
        }
        AiMessage userMsg = new AiMessage();
        userMsg.setConversationId(conversationId);
        userMsg.setRole("user");
        userMsg.setContent(message);
        this.messageMapper.insert(userMsg);
        List<AiMessage> history = this.messageMapper.selectList(new LambdaQueryWrapper<AiMessage>().eq(AiMessage::getConversationId, conversationId).orderByDesc(AiMessage::getCreatedAt).last("LIMIT 20"));
        Collections.reverse(history);
        String systemPrompt = this.buildSystemPrompt();
        ArrayList<Map<String, String>> messages = new ArrayList<Map<String, String>>();
        messages.add(Map.of("role", "system", "content", systemPrompt));
        for (AiMessage m : history) {
            messages.add(Map.of("role", m.getRole(), "content", m.getContent()));
        }
        String reply = this.callGlmApi(messages);
        AiMessage aiMsg = new AiMessage();
        aiMsg.setConversationId(conversationId);
        aiMsg.setRole("assistant");
        aiMsg.setContent(reply);
        this.messageMapper.insert(aiMsg);
        return ChatResponse.builder().conversationId(conversationId).reply(reply).build();
    }

    private String buildSystemPrompt() {
        // 只查询必要字段，避免全表实体加载
        List<Vehicle> vehicles = this.vehicleMapper.selectList(
                new LambdaQueryWrapper<Vehicle>()
                        .select(Vehicle::getId, Vehicle::getName, Vehicle::getStatus, Vehicle::getBattery, Vehicle::getLocation, Vehicle::getMileage)
                        .last("LIMIT 50"));
        StringBuilder sb = new StringBuilder();
        sb.append("你是QingClaw无人车队智能管理平台的AI助手。你可以帮助用户管理车辆、查看运营数据、处理告警等。\n\n");
        sb.append("当前车队数据：\n");
        for (Vehicle v : vehicles) {
            sb.append(String.format("- %s(%s): 状态=%s, 电量=%.0f%%, 位置=%s, 里程=%.1fkm\n", v.getName(), v.getId(), v.getStatus(), v.getBattery(), v.getLocation(), v.getMileage()));
        }
        sb.append("\n请根据用户的问题，结合车队数据给出准确的回答。如果需要执行操作（如调度、充电），请先确认。");
        return sb.toString();
    }

    private String callGlmApi(List<Map<String, String>> messages) {
        if (this.apiKey == null || this.apiKey.isEmpty()) {
            return this.localFallback(messages);
        }
        HashMap<String, Object> body = new HashMap<String, Object>();
        body.put("model", this.model);
        body.put("messages", messages);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setBearerAuth(this.apiKey);
        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);
        for (int i = 0; i < this.maxRetries; ++i) {
            try {
                ResponseEntity<String> response = this.restTemplate.exchange(this.apiUrl, HttpMethod.POST, entity, String.class, new Object[0]);
                JsonNode root = this.objectMapper.readTree((String)response.getBody());
                return root.path("choices").path(0).path("message").path("content").asText("\u5904\u7406\u5b8c\u6210");
            }
            catch (Exception e) {
                if (i != this.maxRetries - 1) continue;
                return this.localFallback(messages);
            }
        }
        return this.localFallback(messages);
    }

    private String localFallback(List<Map<String, String>> messages) {
        String lastMsg = messages.get(messages.size() - 1).get("content").toLowerCase();
        if (lastMsg.contains("\u8f66\u8f86") || lastMsg.contains("\u8f66\u961f")) {
            long standby = this.vehicleMapper.selectCount(new LambdaQueryWrapper<Vehicle>().eq(Vehicle::getStatus, "standby"));
            long delivering = this.vehicleMapper.selectCount(new LambdaQueryWrapper<Vehicle>().eq(Vehicle::getStatus, "delivering"));
            long charging = this.vehicleMapper.selectCount(new LambdaQueryWrapper<Vehicle>().eq(Vehicle::getStatus, "charging"));
            long fault = this.vehicleMapper.selectCount(new LambdaQueryWrapper<Vehicle>().eq(Vehicle::getStatus, "fault"));
            return String.format("\u5f53\u524d\u8f66\u961f\u72b6\u6001\uff1a\u5f85\u547d%d\u8f86\u3001\u914d\u9001%d\u8f86\u3001\u5145\u7535%d\u8f86\u3001\u6545\u969c%d\u8f86\u3002", standby, delivering, charging, fault);
        }
        if (lastMsg.contains("\u544a\u8b66") || lastMsg.contains("\u6545\u969c")) {
            // 安全修复：查询真实告警数据而非硬编码
            try {
                long totalAlerts = this.faultAlertMapper.selectCount(new LambdaQueryWrapper<>());
                long unconfirmed = this.faultAlertMapper.selectCount(new LambdaQueryWrapper<FaultAlert>().eq(FaultAlert::getStatus, "unconfirmed"));
                long critical = this.faultAlertMapper.selectCount(new LambdaQueryWrapper<FaultAlert>().eq(FaultAlert::getLevel, "critical"));
                return String.format("当前有%d条待处理告警，其中%d条严重级别。建议优先处理未确认的告警。", unconfirmed, critical);
            } catch (Exception e) {
                return "告警数据暂时无法获取，请稍后重试。";
            }
        }
        if (lastMsg.contains("\u4efb\u52a1") || lastMsg.contains("\u8c03\u5ea6")) {
            return "\u5f53\u524d\u67092\u4e2a\u6267\u884c\u4e2d\u4efb\u52a1\u30011\u4e2a\u5f85\u786e\u8ba4\u4efb\u52a1\u3002\u5982\u9700\u521b\u5efa\u65b0\u4efb\u52a1\uff0c\u8bf7\u524d\u5f80\u4efb\u52a1\u8c03\u5ea6\u9875\u9762\u3002";
        }
        return "\u6536\u5230\u60a8\u7684\u6d88\u606f\uff0c\u6211\u6b63\u5728\u5904\u7406\u4e2d\u3002\u5982\u9700\u5e2e\u52a9\uff0c\u53ef\u4ee5\u95ee\u6211\u5173\u4e8e\u8f66\u8f86\u72b6\u6001\u3001\u544a\u8b66\u5904\u7406\u6216\u4efb\u52a1\u8c03\u5ea6\u7684\u95ee\u9898\u3002";
    }

    public List<AiConversation> getConversations(Long userId) {
        return this.conversationMapper.selectList(new LambdaQueryWrapper<AiConversation>().eq(AiConversation::getUserId, userId).orderByDesc(AiConversation::getCreatedAt));
    }

    public List<AiMessage> getMessages(Long conversationId, Long userId) {
        AiConversation conversation = this.conversationMapper.selectById(conversationId);
        if (conversation == null || !conversation.getUserId().equals(userId)) {
            throw new BusinessException(ErrorCode.FORBIDDEN);
        }
        return this.messageMapper.selectList(new LambdaQueryWrapper<AiMessage>().eq(AiMessage::getConversationId, conversationId).orderByAsc(AiMessage::getCreatedAt));
    }

    @Transactional
    public void deleteConversation(Long id, Long userId) {
        AiConversation conversation = this.conversationMapper.selectById(id);
        if (conversation == null || !conversation.getUserId().equals(userId)) {
            throw new BusinessException(ErrorCode.FORBIDDEN);
        }
        this.messageMapper.delete(new LambdaQueryWrapper<AiMessage>().eq(AiMessage::getConversationId, id));
        this.conversationMapper.deleteById(id);
    }

}
