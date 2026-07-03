package com.claw.security;

import java.util.List;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.test.context.support.WithSecurityContextFactory;

public class WithMockUserSecurityContextFactory implements WithSecurityContextFactory<WithMockUserId> {

    @Override
    public SecurityContext createSecurityContext(WithMockUserId annotation) {
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        List<SimpleGrantedAuthority> authorities = List.of(
                new SimpleGrantedAuthority("ROLE_ADMIN"),
                new SimpleGrantedAuthority("PERM_vehicle:manage"),
                new SimpleGrantedAuthority("PERM_task:dispatch"),
                new SimpleGrantedAuthority("PERM_fault:manage"),
                new SimpleGrantedAuthority("PERM_alert:manage"),
                new SimpleGrantedAuthority("PERM_fleet:manage"),
                new SimpleGrantedAuthority("PERM_energy:manage"),
                new SimpleGrantedAuthority("PERM_analytics:view"),
                new SimpleGrantedAuthority("PERM_system:settings"),
                new SimpleGrantedAuthority("PERM_user:manage")
        );
        // Principal is the userId (Long), matching how JwtAuthFilter sets it
        UsernamePasswordAuthenticationToken auth =
                new UsernamePasswordAuthenticationToken(annotation.userId(), null, authorities);
        context.setAuthentication(auth);
        return context;
    }
}
