package com.claw.config;

import com.claw.common.TokenBlacklistService;
import com.claw.security.JwtTokenProvider;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;

@Component
public class WebSocketAuthInterceptor implements ChannelInterceptor {

    private static final Logger log = LoggerFactory.getLogger(WebSocketAuthInterceptor.class);
    private final JwtTokenProvider tokenProvider;
    private final TokenBlacklistService tokenBlacklist;

    public WebSocketAuthInterceptor(JwtTokenProvider tokenProvider, TokenBlacklistService tokenBlacklist) {
        this.tokenProvider = tokenProvider;
        this.tokenBlacklist = tokenBlacklist;
    }

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (accessor != null && StompCommand.CONNECT.equals(accessor.getCommand())) {
            String authHeader = accessor.getFirstNativeHeader("Authorization");
            if (authHeader != null && authHeader.startsWith("Bearer ")) {
                String token = authHeader.substring(7);
                if (tokenProvider.validateToken(token)) {
                    // 安全修复：检查令牌是否在黑名单中
                    String jti = tokenProvider.extractJti(token);
                    if (tokenBlacklist.isBlacklisted(jti)) {
                        log.warn("WebSocket CONNECT rejected: token is blacklisted");
                        return null;
                    }
                    try {
                        Long userId = tokenProvider.getUserIdFromToken(token);
                        String roleKey = tokenProvider.getRoleFromToken(token);

                        List<SimpleGrantedAuthority> authorities = new ArrayList<>();
                        authorities.add(new SimpleGrantedAuthority("ROLE_" + roleKey));

                        UsernamePasswordAuthenticationToken auth =
                                new UsernamePasswordAuthenticationToken(userId, null, authorities);
                        accessor.setUser(auth);
                        return message;
                    } catch (Exception e) {
                        log.warn("WebSocket auth failed: {}", e.getMessage());
                    }
                }
            }
            // 认证失败：拒绝连接，返回null阻断消息传递
            log.warn("WebSocket CONNECT rejected: missing or invalid token");
            return null;
        }
        // 非CONNECT帧：检查是否已认证（除CONNECT/DISCONNECT外都需要认证）
        if (accessor != null && accessor.getUser() == null
                && !StompCommand.DISCONNECT.equals(accessor.getCommand())) {
            log.warn("WebSocket {} rejected: not authenticated", accessor.getCommand());
            return null;
        }
        return message;
    }
}
