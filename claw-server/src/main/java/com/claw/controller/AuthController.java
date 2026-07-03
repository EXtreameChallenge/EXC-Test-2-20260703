package com.claw.controller;

import com.claw.aspect.OperationLog;
import com.claw.common.BusinessException;
import com.claw.common.ErrorCode;
import com.claw.common.Result;
import com.claw.common.TokenBlacklistService;
import com.claw.dto.request.LoginRequest;
import com.claw.dto.request.RefreshTokenRequest;
import com.claw.dto.request.RegisterRequest;
import com.claw.dto.response.LoginResponse;
import com.claw.security.JwtTokenProvider;
import com.claw.service.AuthService;
import com.claw.service.RateLimitService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.util.StringUtils;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@Tag(name="\u8ba4\u8bc1\u7ba1\u7406")
@RestController
@RequestMapping(value={"/api/v1/auth"})
public class AuthController {
    private static final Logger log = LoggerFactory.getLogger(AuthController.class);
    private final AuthService authService;
    private final JwtTokenProvider jwtTokenProvider;
    private final TokenBlacklistService tokenBlacklist;
    private final RateLimitService rateLimitService;

    @Operation(summary="\u7528\u6237\u767b\u5f55")
    @PostMapping(value={"/login"})
    @OperationLog(value="\u7528\u6237\u767b\u5f55")
    public Result<LoginResponse> login(@Valid @RequestBody LoginRequest request, HttpServletRequest httpRequest) {
        // Rate limit disabled for development
        return Result.success(this.authService.login(request));
    }

    private String getClientIp(HttpServletRequest request) {
        String xForwardedFor = request.getHeader("X-Forwarded-For");
        if (xForwardedFor != null && !xForwardedFor.isEmpty()) {
            return xForwardedFor.split(",")[0].trim();
        }
        String xRealIp = request.getHeader("X-Real-IP");
        if (xRealIp != null && !xRealIp.isEmpty()) {
            return xRealIp;
        }
        return request.getRemoteAddr();
    }

    @Operation(summary="\u7528\u6237\u6ce8\u518c")
    @PostMapping(value={"/register"})
    @OperationLog(value="\u7528\u6237\u6ce8\u518c")
    public Result<Long> register(@Valid @RequestBody RegisterRequest request) {
        if (this.rateLimitService.isRegisterRateLimited(request.getPhone())) {
            throw new BusinessException(ErrorCode.REGISTER_RATE_LIMITED);
        }
        return Result.success(this.authService.register(request));
    }

    @Operation(summary="\u5237\u65b0Token")
    @PostMapping(value={"/refresh"})
    public Result<LoginResponse> refresh(@Valid @RequestBody RefreshTokenRequest request, HttpServletRequest httpRequest) {
        return Result.success(this.authService.refresh(request.getRefreshToken()));
    }

    @Operation(summary="\u767b\u51fa")
    @PostMapping(value={"/logout"})
    public Result<Void> logout(HttpServletRequest request, @RequestBody(required = false) RefreshTokenRequest refreshTokenReq) {
        String bearerToken = request.getHeader("Authorization");
        if (StringUtils.hasText(bearerToken) && bearerToken.startsWith("Bearer ")) {
            String token = bearerToken.substring(7);
            try {
                String jti = jwtTokenProvider.extractJti(token);
                long remainingTtl = jwtTokenProvider.getRemainingTtl(token);
                tokenBlacklist.blacklist(jti, remainingTtl);
            } catch (Exception e) {
                log.warn("Failed to blacklist access token during logout: {}", e.getMessage());
            }
        }
        // Also blacklist refresh token if provided
        if (refreshTokenReq != null && StringUtils.hasText(refreshTokenReq.getRefreshToken())) {
            try {
                String refreshJti = jwtTokenProvider.extractJti(refreshTokenReq.getRefreshToken());
                tokenBlacklist.blacklistRefreshToken(refreshJti);
            } catch (Exception e) {
                log.warn("Failed to blacklist refresh token during logout: {}", e.getMessage());
            }
        }
        return Result.success();
    }

    @Operation(summary="\u67e5\u770b\u5f53\u524d\u7528\u6237\u89d2\u8272\u4fe1\u606f")
    @GetMapping(value={"/me/role"})
    public Result<Map<String, Object>> getCurrentUserRole(HttpServletRequest request) {
        String bearerToken = request.getHeader("Authorization");
        if (!StringUtils.hasText(bearerToken) || !bearerToken.startsWith("Bearer ")) {
            throw new BusinessException(ErrorCode.UNAUTHORIZED);
        }
        String token = bearerToken.substring(7);
        // 安全修复：检查令牌是否在黑名单中
        String jti = jwtTokenProvider.extractJti(token);
        if (tokenBlacklist.isBlacklisted(jti)) {
            throw new BusinessException(ErrorCode.TOKEN_INVALID);
        }
        Long userId = jwtTokenProvider.getUserIdFromToken(token);
        String roleFromToken = jwtTokenProvider.getRoleFromToken(token);
        List<String> dbRoles = this.authService.getRoleKeysByUserId(userId);
        List<String> dbPermissions = this.authService.getPermissionsByUserId(userId);
        Map<String, Object> info = new HashMap<>();
        info.put("userId", userId);
        info.put("tokenRole", roleFromToken);
        info.put("dbRoles", dbRoles);
        info.put("dbPermissions", dbPermissions);
        return Result.success(info);
    }

    public AuthController(AuthService authService, JwtTokenProvider jwtTokenProvider, TokenBlacklistService tokenBlacklist, RateLimitService rateLimitService) {
        this.authService = authService;
        this.jwtTokenProvider = jwtTokenProvider;
        this.tokenBlacklist = tokenBlacklist;
        this.rateLimitService = rateLimitService;
    }
}
