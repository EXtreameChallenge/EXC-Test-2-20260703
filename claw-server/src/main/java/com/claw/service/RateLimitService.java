package com.claw.service;

import jakarta.annotation.PreDestroy;
import org.springframework.stereotype.Service;

import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

@Service
public class RateLimitService {

    private final ConcurrentHashMap<String, RequestCounter> counters = new ConcurrentHashMap<>();
    private final ScheduledExecutorService cleanupExecutor;

    private static class RequestCounter {
        final AtomicInteger count = new AtomicInteger(0);
        volatile long windowStart = System.currentTimeMillis();
    }

    public RateLimitService() {
        // 每5分钟清理过期的计数器，防止内存泄漏
        this.cleanupExecutor = Executors.newSingleThreadScheduledExecutor(r -> {
            Thread t = new Thread(r, "rate-limit-cleanup");
            t.setDaemon(true);
            return t;
        });
        this.cleanupExecutor.scheduleAtFixedRate(this::cleanup, 5, 5, TimeUnit.MINUTES);
    }

    @PreDestroy
    public void destroy() {
        cleanupExecutor.shutdown();
    }

    /**
     * 检查是否超过速率限制
     * @param key 限流键（如 userId 或 IP）
     * @param maxRequests 窗口期内最大请求数
     * @param windowMs 窗口期毫秒数
     * @return true 表示被限流（超过限制）
     */
    public boolean isRateLimited(String key, int maxRequests, long windowMs) {
        RequestCounter counter = counters.compute(key, (k, existing) -> {
            if (existing == null || System.currentTimeMillis() - existing.windowStart > windowMs) {
                RequestCounter fresh = new RequestCounter();
                fresh.count.incrementAndGet();
                return fresh;
            }
            existing.count.incrementAndGet();
            return existing;
        });

        return counter.count.get() > maxRequests;
    }

    /**
     * AI聊天限流：每用户每分钟最多20次请求
     */
    public boolean isAiChatRateLimited(Long userId) {
        return isRateLimited("ai_chat:" + userId, 20, 60_000);
    }

    /**
     * 语音识别限流：每用户每分钟最多5次请求
     */
    public boolean isVoiceRateLimited(Long userId) {
        return isRateLimited("voice:" + userId, 5, 60_000);
    }

    /**
     * 登录限流：每用户名每分钟最多30次尝试
     */
    public boolean isLoginRateLimited(String username) {
        return isRateLimited("login:" + username, 30, 60_000);
    }

    /**
     * IP登录限流：每IP每分钟最多100次登录尝试
     */
    public boolean isLoginIpRateLimited(String ip) {
        return isRateLimited("login_ip:" + ip, 100, 60_000);
    }

    /**
     * 注册限流：每手机号每分钟最多10次尝试
     */
    public boolean isRegisterRateLimited(String phone) {
        return isRateLimited("register:" + phone, 10, 60_000);
    }

    /**
     * 清理过期的计数器（窗口期超过2倍的条目视为过期）
     */
    private void cleanup() {
        long now = System.currentTimeMillis();
        long maxWindowMs = 120_000; // 2分钟（最大窗口期60秒的2倍）
        counters.entrySet().removeIf(entry -> now - entry.getValue().windowStart > maxWindowMs);
    }
}
