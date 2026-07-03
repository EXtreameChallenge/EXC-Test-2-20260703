package com.claw.config;

import com.claw.security.JwtAuthFilter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.config.Customizer;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.config.annotation.authentication.configuration.AuthenticationConfiguration;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.annotation.web.configurers.AbstractHttpConfigurer;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.header.writers.XXssProtectionHeaderWriter;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
public class SecurityConfig {
    private final JwtAuthFilter jwtAuthFilter;

    @Value("${server.ssl.enabled:false}")
    private boolean sslEnabled;

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        http
            .cors(Customizer.withDefaults())
            .csrf(AbstractHttpConfigurer::disable)
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .headers(headers -> headers
                .xssProtection(xss -> xss.headerValue(XXssProtectionHeaderWriter.HeaderValue.ENABLED_MODE_BLOCK))
                .contentSecurityPolicy(csp -> csp.policyDirectives("default-src 'self'; frame-ancestors 'none'"))
            )
            .authorizeHttpRequests(auth -> auth
                .requestMatchers("/api/v1/auth/**").permitAll()
                .requestMatchers("/api/health").permitAll()
                .requestMatchers("/swagger-ui/**", "/v3/api-docs/**", "/swagger-ui.html").permitAll()
                .requestMatchers("/druid/**").hasRole("admin")
                // 安全修复：WebSocket只允许CONNECT帧，其他操作需要认证
                // 放行 /ws 及其 SockJS 子路径（如 /ws/info），否则 SockJS 握手探测请求会被拦截返回 403
                .requestMatchers("/ws", "/ws/**").permitAll()
                .requestMatchers(org.springframework.http.HttpMethod.OPTIONS, "/**").permitAll()
                // 安全修复：限制Actuator端点访问
                .requestMatchers("/actuator/health").permitAll()
                .requestMatchers("/actuator/info").permitAll()
                .requestMatchers("/actuator/**").hasRole("admin")
                // 安全修复：添加角色-based访问控制
                .requestMatchers("/api/v1/users/**").hasAnyRole("admin", "operator")
                .requestMatchers("/api/v1/roles/**").hasRole("admin")
                .requestMatchers("/api/v1/vehicles/**").hasAnyRole("admin", "operator", "driver")
                .requestMatchers("/api/v1/tasks/**").hasAnyRole("admin", "operator")
                .requestMatchers("/api/v1/alerts/**").hasAnyRole("admin", "operator")
                .requestMatchers("/api/v1/workorders/**").hasAnyRole("admin", "operator")
                .requestMatchers("/api/v1/routes/**").hasAnyRole("admin", "operator")
                .requestMatchers("/api/v1/geofences/**").hasAnyRole("admin", "operator")
                .requestMatchers("/api/v1/analytics/**").hasAnyRole("admin", "operator", "viewer")
                .requestMatchers("/api/v1/ai/**").hasAnyRole("admin", "operator", "driver")
                .requestMatchers("/api/v1/export/**").hasAnyRole("admin", "operator")
                .anyRequest().authenticated()
            )
            .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);

        if (sslEnabled) {
            http.requiresChannel(channel -> channel.anyRequest().requiresSecure());
        }

        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(10);
    }

    @Bean
    public AuthenticationManager authenticationManager(AuthenticationConfiguration config) throws Exception {
        return config.getAuthenticationManager();
    }

    public SecurityConfig(JwtAuthFilter jwtAuthFilter) {
        this.jwtAuthFilter = jwtAuthFilter;
    }
}
