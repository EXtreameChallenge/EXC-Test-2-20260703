package com.claw.common;

public interface TokenBlacklistService {
    void blacklist(String jti, long ttlMillis);
    boolean isBlacklisted(String jti);
    void blacklistRefreshToken(String jti);
    boolean isRefreshTokenBlacklisted(String jti);
}
