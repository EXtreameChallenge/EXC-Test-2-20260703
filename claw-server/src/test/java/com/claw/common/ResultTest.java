package com.claw.common;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class ResultTest {

    @Test
    void success_noArgs() {
        Result<String> result = Result.success();
        assertEquals(200, result.getCode());
        assertEquals("操作成功", result.getMessage());
        assertNull(result.getData());
    }

    @Test
    void success_withData() {
        Result<String> result = Result.success("test data");
        assertEquals(200, result.getCode());
        assertEquals("操作成功", result.getMessage());
        assertEquals("test data", result.getData());
    }

    @Test
    void success_withMessageAndData() {
        Result<Integer> result = Result.success("自定义消息", 42);
        assertEquals(200, result.getCode());
        assertEquals("自定义消息", result.getMessage());
        assertEquals(42, result.getData());
    }

    @Test
    void error_withErrorCode() {
        Result<Void> result = Result.error(ErrorCode.BAD_REQUEST);
        assertEquals(400, result.getCode());
        assertEquals("请求参数错误", result.getMessage());
    }

    @Test
    void error_withErrorCodeAndMessage() {
        Result<Void> result = Result.error(ErrorCode.NOT_FOUND, "用户不存在");
        assertEquals(404, result.getCode());
        assertEquals("用户不存在", result.getMessage());
    }

    @Test
    void error_withCodeAndMessage() {
        Result<Void> result = Result.error(500, "服务器错误");
        assertEquals(500, result.getCode());
        assertEquals("服务器错误", result.getMessage());
    }

    @Test
    void equals_sameValues() {
        Result<String> r1 = Result.success("data");
        Result<String> r2 = Result.success("data");
        assertEquals(r1, r2);
        assertEquals(r1.hashCode(), r2.hashCode());
    }

    @Test
    void equals_differentValues() {
        Result<String> r1 = Result.success("data1");
        Result<String> r2 = Result.success("data2");
        assertNotEquals(r1, r2);
    }

    @Test
    void toString_containsFields() {
        Result<String> result = Result.success("test");
        String str = result.toString();
        assertTrue(str.contains("code=200"));
        assertTrue(str.contains("message=操作成功"));
        assertTrue(str.contains("data=test"));
    }
}
