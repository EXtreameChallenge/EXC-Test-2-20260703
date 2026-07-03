package com.claw.security;

import com.claw.common.ErrorCode;
import com.claw.common.Result;
import com.claw.common.TokenBlacklistService;
import com.claw.mapper.SysRoleMapper;
import com.claw.security.JwtTokenProvider;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletRequest;
import jakarta.servlet.ServletResponse;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.concurrent.TimeUnit;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.util.StringUtils;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class JwtAuthFilter
extends OncePerRequestFilter {
    private static final Logger log = LoggerFactory.getLogger(JwtAuthFilter.class);
    private final JwtTokenProvider tokenProvider;
    private final SysRoleMapper roleMapper;
    private final ObjectMapper objectMapper;
    private final TokenBlacklistService tokenBlacklist;

    // 缓存用户权限列表，5分钟过期，最大1000个用户
    private final Cache<Long, List<String>> permissionCache = Caffeine.newBuilder()
            .maximumSize(1000)
            .expireAfterWrite(5, TimeUnit.MINUTES)
            .build();

    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain filterChain) throws ServletException, IOException {
        String path = request.getRequestURI();
        // Skip JWT validation for public endpoints (login, register, refresh, health, swagger, etc.)
        if (path.startsWith("/api/v1/auth/") || path.startsWith("/actuator/")
                || path.startsWith("/swagger") || path.startsWith("/v3/api-docs")
                || path.startsWith("/ws") || path.equals("/api/health")) {
            filterChain.doFilter(request, response);
            return;
        }
        String token = this.resolveToken(request);
        if (StringUtils.hasText((String)token)) {
            if (!this.tokenProvider.validateToken(token)) {
                // Token present but invalid/expired — return 401 so frontend can refresh
                this.sendErrorResponse(response, ErrorCode.TOKEN_EXPIRED);
                return;
            }
            // Check if token has been blacklisted (e.g., after logout)
            String jti = this.tokenProvider.extractJti(token);
            if (this.tokenBlacklist.isBlacklisted(jti)) {
                this.sendErrorResponse(response, ErrorCode.TOKEN_INVALID);
                return;
            }
            try {
                Long userId = this.tokenProvider.getUserIdFromToken(token);
                String roleKey = this.tokenProvider.getRoleFromToken(token);
                HashSet<SimpleGrantedAuthority> authorities = new HashSet<SimpleGrantedAuthority>();
                authorities.add(new SimpleGrantedAuthority("ROLE_" + roleKey));
                try {
                    List<String> permissions = permissionCache.get(userId, uid -> {
                        try {
                            return this.roleMapper.selectPermissionsByUserId(uid);
                        } catch (Exception e) {
                            log.warn("Query permissions failed for userId={}", uid, e);
                            return null; // null signals DB failure vs empty result
                        }
                    });
                    if (permissions != null) {
                        for (String perm : permissions) {
                            // permission_key already stored as "PERM_xxx" in DB
                            authorities.add(new SimpleGrantedAuthority(perm));
                        }
                    } else {
                        // DB failure — deny access rather than risk privilege escalation
                        log.error("Permission query returned null for userId={}, denying access", userId);
                        this.sendErrorResponse(response, ErrorCode.FORBIDDEN);
                        return;
                    }
                }
                catch (Exception e) {
                    log.error("Permission resolution error for userId={}, denying access", userId, e);
                    this.sendErrorResponse(response, ErrorCode.FORBIDDEN);
                    return;
                }
                log.debug("JWT Auth: userId={}, role={}, authorities={}", userId, roleKey, authorities);

                UsernamePasswordAuthenticationToken authentication = new UsernamePasswordAuthenticationToken(userId, null, authorities);
                SecurityContextHolder.getContext().setAuthentication((Authentication)authentication);
            }
            catch (Exception e) {
                this.sendErrorResponse(response, ErrorCode.TOKEN_INVALID);
                return;
            }
        }
        filterChain.doFilter((ServletRequest)request, (ServletResponse)response);
    }

    private void addRoleBasedPermissions(String roleKey, Set<SimpleGrantedAuthority> authorities) {
        switch (roleKey) {
            case "admin": {
                authorities.add(new SimpleGrantedAuthority("PERM_vehicle:manage"));
                authorities.add(new SimpleGrantedAuthority("PERM_task:manage"));
                authorities.add(new SimpleGrantedAuthority("PERM_alert:manage"));
                authorities.add(new SimpleGrantedAuthority("PERM_workorder:manage"));
                authorities.add(new SimpleGrantedAuthority("PERM_user:manage"));
                authorities.add(new SimpleGrantedAuthority("PERM_system:config"));
                authorities.add(new SimpleGrantedAuthority("PERM_task:dispatch"));
                authorities.add(new SimpleGrantedAuthority("PERM_fleet:manage"));
                authorities.add(new SimpleGrantedAuthority("PERM_energy:manage"));
                authorities.add(new SimpleGrantedAuthority("PERM_analytics:view"));
                authorities.add(new SimpleGrantedAuthority("PERM_fault:manage"));
                authorities.add(new SimpleGrantedAuthority("PERM_system:settings"));
                break;
            }
            case "operator": {
                authorities.add(new SimpleGrantedAuthority("PERM_fleet:manage"));
                authorities.add(new SimpleGrantedAuthority("PERM_task:dispatch"));
                authorities.add(new SimpleGrantedAuthority("PERM_energy:manage"));
                authorities.add(new SimpleGrantedAuthority("PERM_analytics:view"));
                authorities.add(new SimpleGrantedAuthority("PERM_ai:chat"));
                authorities.add(new SimpleGrantedAuthority("PERM_fault:manage"));
                authorities.add(new SimpleGrantedAuthority("PERM_vehicle:manage"));
                break;
            }
            case "driver": {
                authorities.add(new SimpleGrantedAuthority("PERM_vehicle:manage"));
                authorities.add(new SimpleGrantedAuthority("PERM_analytics:view"));
                authorities.add(new SimpleGrantedAuthority("PERM_ai:chat"));
                break;
            }
            case "viewer": {
                authorities.add(new SimpleGrantedAuthority("PERM_analytics:view"));
            }
        }
    }

    private String resolveToken(HttpServletRequest request) {
        String bearerToken = request.getHeader("Authorization");
        if (StringUtils.hasText((String)bearerToken) && bearerToken.startsWith("Bearer ")) {
            return bearerToken.substring(7);
        }
        return null;
    }

    private void sendErrorResponse(HttpServletResponse response, ErrorCode errorCode) throws IOException {
        response.setContentType("application/json;charset=UTF-8");
        int httpStatus = (errorCode == ErrorCode.TOKEN_EXPIRED || errorCode == ErrorCode.TOKEN_INVALID)
                ? HttpServletResponse.SC_UNAUTHORIZED
                : HttpServletResponse.SC_FORBIDDEN;
        response.setStatus(httpStatus);
        Result result = Result.error(errorCode);
        response.getWriter().write(this.objectMapper.writeValueAsString(result));
    }

    public JwtAuthFilter(JwtTokenProvider tokenProvider, SysRoleMapper roleMapper, ObjectMapper objectMapper, TokenBlacklistService tokenBlacklist) {
        this.tokenProvider = tokenProvider;
        this.roleMapper = roleMapper;
        this.objectMapper = objectMapper;
        this.tokenBlacklist = tokenBlacklist;
    }
}
