package com.claw.common;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class ErrorCodeTest {

    @Test
    void success_hasCorrectCodeAndMessage() {
        assertEquals(200, ErrorCode.SUCCESS.getCode());
        assertEquals("操作成功", ErrorCode.SUCCESS.getMessage());
    }

    @Test
    void badRequest_hasCorrectCodeAndMessage() {
        assertEquals(400, ErrorCode.BAD_REQUEST.getCode());
        assertEquals("请求参数错误", ErrorCode.BAD_REQUEST.getMessage());
    }

    @Test
    void unauthorized_hasCorrectCodeAndMessage() {
        assertEquals(401, ErrorCode.UNAUTHORIZED.getCode());
        assertEquals("未认证，请先登录", ErrorCode.UNAUTHORIZED.getMessage());
    }

    @Test
    void forbidden_hasCorrectCodeAndMessage() {
        assertEquals(403, ErrorCode.FORBIDDEN.getCode());
        assertEquals("无权限访问", ErrorCode.FORBIDDEN.getMessage());
    }

    @Test
    void notFound_hasCorrectCodeAndMessage() {
        assertEquals(404, ErrorCode.NOT_FOUND.getCode());
        assertEquals("资源不存在", ErrorCode.NOT_FOUND.getMessage());
    }

    @Test
    void usernameExists_hasCorrectCode() {
        assertEquals(1001, ErrorCode.USERNAME_EXISTS.getCode());
    }

    @Test
    void loginFailed_hasCorrectCode() {
        assertEquals(1002, ErrorCode.LOGIN_FAILED.getCode());
    }

    @Test
    void values_containsAllErrors() {
        ErrorCode[] values = ErrorCode.values();
        assertTrue(values.length >= 15);
    }

    @Test
    void valueOf_validName() {
        assertEquals(ErrorCode.SUCCESS, ErrorCode.valueOf("SUCCESS"));
    }
}
