package com.claw.common;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import java.util.concurrent.TimeUnit;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Component;

@Component
@Primary
public class LocalTokenBlacklist implements TokenBlacklistService {

    private static final long MAX_CACHE_SIZE = 10000;

    private final Cache<String, Boolean> blacklist = Caffeine.newBuilder()
            .maximumSize(MAX_CACHE_SIZE)
            .expireAfterWrite(24, TimeUnit.HOURS)
            .build();

    private final Cache<String, Boolean> refreshTokenBlacklist = Caffeine.newBuilder()
            .maximumSize(MAX_CACHE_SIZE)
            .expireAfterWrite(7, TimeUnit.DAYS)
            .build();

    public void blacklist(String jti, long ttlMillis) {
        if (jti == null || ttlMillis <= 0) {
            return;
        }
        blacklist.put(jti, Boolean.TRUE);
    }

    public boolean isBlacklisted(String jti) {
        if (jti == null) {
            return false;
        }
        return blacklist.getIfPresent(jti) != null;
    }

    public void blacklistRefreshToken(String jti) {
        if (jti == null) {
            return;
        }
        refreshTokenBlacklist.put(jti, Boolean.TRUE);
    }

    public boolean isRefreshTokenBlacklisted(String jti) {
        if (jti == null) {
            return false;
        }
        return refreshTokenBlacklist.getIfPresent(jti) != null;
    }
}
