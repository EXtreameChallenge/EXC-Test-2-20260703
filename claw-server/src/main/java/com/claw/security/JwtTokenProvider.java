package com.claw.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import java.nio.charset.StandardCharsets;
import java.security.Key;
import java.util.Date;
import java.util.UUID;
import javax.crypto.SecretKey;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class JwtTokenProvider {
    private final SecretKey key;
    private final long accessTokenExpiration;
    private final long refreshTokenExpiration;

    public JwtTokenProvider(@Value(value="${jwt.secret}") String secret, @Value(value="${jwt.access-token-expiration}") long accessTokenExpiration, @Value(value="${jwt.refresh-token-expiration}") long refreshTokenExpiration) {
        if (secret == null || secret.isBlank() || secret.contains("${")) {
            throw new IllegalStateException("JWT_SECRET environment variable is not set. Application cannot start without a valid JWT secret.");
        }
        if (secret.getBytes(StandardCharsets.UTF_8).length < 32) {
            throw new IllegalStateException("JWT_SECRET must be at least 32 characters (256 bits) for HMAC-SHA security.");
        }
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.accessTokenExpiration = accessTokenExpiration;
        this.refreshTokenExpiration = refreshTokenExpiration;
    }

    public String generateAccessToken(Long userId, String roleKey) {
        Date now = new Date();
        Date expiryDate = new Date(now.getTime() + this.accessTokenExpiration);
        return Jwts.builder().id(UUID.randomUUID().toString()).subject(String.valueOf(userId)).claim("role", (Object)roleKey).issuedAt(now).expiration(expiryDate).signWith((Key)this.key).compact();
    }

    public String generateRefreshToken(Long userId) {
        Date now = new Date();
        Date expiryDate = new Date(now.getTime() + this.refreshTokenExpiration);
        return Jwts.builder().id(UUID.randomUUID().toString()).subject(String.valueOf(userId)).claim("type", "refresh").issuedAt(now).expiration(expiryDate).signWith((Key)this.key).compact();
    }

    public Long getUserIdFromToken(String token) {
        Claims claims = this.parseToken(token);
        return Long.parseLong(claims.getSubject());
    }

    public String getRoleFromToken(String token) {
        Claims claims = this.parseToken(token);
        return (String)claims.get("role", String.class);
    }

    public boolean validateToken(String token) {
        try {
            this.parseToken(token);
            return true;
        }
        catch (JwtException | IllegalArgumentException e) {
            return false;
        }
    }

    public boolean isRefreshToken(String token) {
        Claims claims = this.parseToken(token);
        return "refresh".equals(claims.get("type", String.class));
    }

    public String extractJti(String token) {
        Claims claims = this.parseToken(token);
        return claims.getId();
    }

    public long getRemainingTtl(String token) {
        Claims claims = this.parseToken(token);
        Date expiration = claims.getExpiration();
        if (expiration == null) {
            return 0;
        }
        long remaining = expiration.getTime() - System.currentTimeMillis();
        return Math.max(remaining, 0);
    }

    public long getAccessTokenExpiration() {
        return this.accessTokenExpiration;
    }

    private Claims parseToken(String token) {
        return (Claims)Jwts.parser().verifyWith(this.key).build().parseSignedClaims((CharSequence)token).getPayload();
    }
}
