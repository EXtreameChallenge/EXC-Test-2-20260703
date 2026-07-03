package com.claw.common;

import com.github.benmanes.caffeine.cache.Cache;
import com.github.benmanes.caffeine.cache.Caffeine;
import java.util.concurrent.TimeUnit;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.condition.ConditionalOnBean;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnBean(StringRedisTemplate.class)
public class TokenBlacklist implements TokenBlacklistService {

    private static final Logger log = LoggerFactory.getLogger(TokenBlacklist.class);
    private static final long MAX_CACHE_SIZE = 10000;
    private static final String BLACKLIST_PREFIX = "token:blacklist:";
    private static final String REFRESH_BLACKLIST_PREFIX = "token:refresh:blacklist:";

    @Autowired(required = false)
    private StringRedisTemplate redisTemplate;

    private final Cache<String, Boolean> localBlacklist = Caffeine.newBuilder()
            .maximumSize(MAX_CACHE_SIZE)
            .expireAfterWrite(24, TimeUnit.HOURS)
            .build();

    private final Cache<String, Boolean> localRefreshBlacklist = Caffeine.newBuilder()
            .maximumSize(MAX_CACHE_SIZE)
            .expireAfterWrite(7, TimeUnit.DAYS)
            .build();

    public void blacklist(String jti, long ttlMillis) {
        if (jti == null || ttlMillis <= 0) {
            return;
        }
        localBlacklist.put(jti, Boolean.TRUE);
        if (redisTemplate != null) {
            try {
                redisTemplate.opsForValue().set(BLACKLIST_PREFIX + jti, "1", ttlMillis, TimeUnit.MILLISECONDS);
            } catch (Exception e) {
                log.warn("Failed to blacklist token in Redis: {}", e.getMessage());
            }
        }
    }

    public boolean isBlacklisted(String jti) {
        if (jti == null) {
            return false;
        }
        if (localBlacklist.getIfPresent(jti) != null) {
            return true;
        }
        if (redisTemplate != null) {
            try {
                return Boolean.TRUE.equals(redisTemplate.hasKey(BLACKLIST_PREFIX + jti));
            } catch (Exception e) {
                log.warn("Failed to check blacklist in Redis: {}", e.getMessage());
            }
        }
        return false;
    }

    public void blacklistRefreshToken(String jti) {
        if (jti == null) {
            return;
        }
        localRefreshBlacklist.put(jti, Boolean.TRUE);
        if (redisTemplate != null) {
            try {
                redisTemplate.opsForValue().set(REFRESH_BLACKLIST_PREFIX + jti, "1", 7, TimeUnit.DAYS);
            } catch (Exception e) {
                log.warn("Failed to blacklist refresh token in Redis: {}", e.getMessage());
            }
        }
    }

    public boolean isRefreshTokenBlacklisted(String jti) {
        if (jti == null) {
            return false;
        }
        if (localRefreshBlacklist.getIfPresent(jti) != null) {
            return true;
        }
        if (redisTemplate != null) {
            try {
                return Boolean.TRUE.equals(redisTemplate.hasKey(REFRESH_BLACKLIST_PREFIX + jti));
            } catch (Exception e) {
                log.warn("Failed to check refresh blacklist in Redis: {}", e.getMessage());
            }
        }
        return false;
    }
}
