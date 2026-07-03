package com.claw.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class RateLimitServiceTest {

    private RateLimitService rateLimitService;

    @BeforeEach
    void setUp() {
        rateLimitService = new RateLimitService();
    }

    @Test
    void isRateLimited_withinLimit_returnsFalse() {
        assertFalse(rateLimitService.isRateLimited("test-key", 5, 60_000));
    }

    @Test
    void isRateLimited_exceedsLimit_returnsTrue() {
        String key = "test-key";
        int maxRequests = 3;
        long windowMs = 60_000;

        // 使用完配额
        rateLimitService.isRateLimited(key, maxRequests, windowMs);
        rateLimitService.isRateLimited(key, maxRequests, windowMs);
        rateLimitService.isRateLimited(key, maxRequests, windowMs);

        // 第4次应该被限流
        assertTrue(rateLimitService.isRateLimited(key, maxRequests, windowMs));
    }

    @Test
    void isAiChatRateLimited_firstRequest_notLimited() {
        assertFalse(rateLimitService.isAiChatRateLimited(1L));
    }

    @Test
    void isAiChatRateLimited_differentUsers_independent() {
        Long user1 = 1L;
        Long user2 = 2L;

        // User1 发送20次请求
        for (int i = 0; i < 20; i++) {
            rateLimitService.isAiChatRateLimited(user1);
        }

        // User1 被限流，User2 不受影响
        assertTrue(rateLimitService.isAiChatRateLimited(user1));
        assertFalse(rateLimitService.isAiChatRateLimited(user2));
    }

    @Test
    void isVoiceRateLimited_firstRequest_notLimited() {
        assertFalse(rateLimitService.isVoiceRateLimited(1L));
    }

    @Test
    void isVoiceRateLimited_exceedsLimit_returnsTrue() {
        Long userId = 1L;

        // 使用完5次配额
        for (int i = 0; i < 5; i++) {
            rateLimitService.isVoiceRateLimited(userId);
        }

        // 第6次应该被限流
        assertTrue(rateLimitService.isVoiceRateLimited(userId));
    }

    @Test
    void isRateLimited_differentKeys_independent() {
        String key1 = "user:1";
        String key2 = "user:2";

        // Key1 使用完配额
        for (int i = 0; i < 3; i++) {
            rateLimitService.isRateLimited(key1, 2, 60_000);
        }

        // Key1 被限流，Key2 不受影响
        assertTrue(rateLimitService.isRateLimited(key1, 2, 60_000));
        assertFalse(rateLimitService.isRateLimited(key2, 2, 60_000));
    }
}
