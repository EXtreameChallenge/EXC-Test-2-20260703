package com.claw.controller;

import com.claw.common.Result;
import com.claw.dto.request.ChatRequest;
import com.claw.dto.response.ChatResponse;
import com.claw.dto.response.VoiceResponse;
import com.claw.entity.AiConversation;
import com.claw.entity.AiMessage;
import com.claw.service.AiChatService;
import com.claw.service.RateLimitService;
import com.claw.service.VoiceService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@Tag(name="AI\u667a\u80fd\u4f53")
@RestController
@RequestMapping(value={"/api/v1/ai"})
public class AiChatController {
    private static final Logger log = LoggerFactory.getLogger(AiChatController.class);
    private final AiChatService chatService;
    private final VoiceService voiceService;
    private final RateLimitService rateLimitService;

    @Operation(summary="AI\u5bf9\u8bdd")
    @PostMapping(value={"/chat"})
    public Result<ChatResponse> chat(@Valid @RequestBody ChatRequest body, Authentication auth) {
        Long userId = (Long)auth.getPrincipal();
        if (rateLimitService.isAiChatRateLimited(userId)) {
            return Result.error(429, "请求过于频繁，请稍后再试");
        }
        return Result.success(this.chatService.chat(userId, body.getMessage(), body.getConversationId()));
    }

    @Operation(summary="\u5bf9\u8bdd\u5217\u8868")
    @GetMapping(value={"/conversations"})
    public Result<List<AiConversation>> conversations(Authentication auth) {
        Long userId = (Long)auth.getPrincipal();
        return Result.success(this.chatService.getConversations(userId));
    }

    @Operation(summary="\u5bf9\u8bdd\u6d88\u606f")
    @GetMapping(value={"/conversations/{id}/messages"})
    public Result<List<AiMessage>> messages(@PathVariable Long id, Authentication auth) {
        Long userId = (Long)auth.getPrincipal();
        return Result.success(this.chatService.getMessages(id, userId));
    }

    @Operation(summary="\u5220\u9664\u5bf9\u8bdd")
    @DeleteMapping(value={"/conversations/{id}"})
    public Result<Void> deleteConversation(@PathVariable Long id, Authentication auth) {
        Long userId = (Long)auth.getPrincipal();
        this.chatService.deleteConversation(id, userId);
        return Result.success();
    }

    @Operation(summary="语音识别")
    @PostMapping(value={"/voice"})
    public Result<VoiceResponse> voice(@RequestParam("audio") MultipartFile audio, Authentication auth, HttpServletResponse response) {
        Long userId = (Long)auth.getPrincipal();
        if (rateLimitService.isVoiceRateLimited(userId)) {
            response.setStatus(429);
            return Result.error(429, "语音识别请求过于频繁，请稍后再试");
        }
        try {
            String text = this.voiceService.transcribe(audio);
            return Result.success(VoiceResponse.builder().text(text).build());
        } catch (Exception e) {
            log.error("Voice transcription failed", e);
            response.setStatus(500);
            String detail = e.getMessage();
            if (e instanceof org.springframework.web.client.HttpClientErrorException) {
                detail = ((org.springframework.web.client.HttpClientErrorException) e).getResponseBodyAsString();
            }
            return Result.error(500, "语音识别失败: " + (detail != null ? detail : e.getClass().getSimpleName()));
        }
    }

    public AiChatController(AiChatService chatService, VoiceService voiceService, RateLimitService rateLimitService) {
        this.chatService = chatService;
        this.voiceService = voiceService;
        this.rateLimitService = rateLimitService;
    }
}
