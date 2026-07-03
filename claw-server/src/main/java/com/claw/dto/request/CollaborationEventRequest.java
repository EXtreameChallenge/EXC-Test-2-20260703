package com.claw.dto.request;

import jakarta.validation.constraints.NotBlank;
import java.util.Collections;
import java.util.Map;

public class CollaborationEventRequest {
    @NotBlank(message = "事件类型不能为空")
    private String eventType;

    private Long targetUserId;
    private String sourceDevice = "pc";
    private Map<String, Object> payload = Collections.emptyMap();

    public String getEventType() { return eventType; }
    public void setEventType(String eventType) { this.eventType = eventType; }
    public Long getTargetUserId() { return targetUserId; }
    public void setTargetUserId(Long targetUserId) { this.targetUserId = targetUserId; }
    public String getSourceDevice() { return sourceDevice; }
    public void setSourceDevice(String sourceDevice) { this.sourceDevice = sourceDevice; }
    public Map<String, Object> getPayload() { return payload; }
    public void setPayload(Map<String, Object> payload) { this.payload = payload; }
}
