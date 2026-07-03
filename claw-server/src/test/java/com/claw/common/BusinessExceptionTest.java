package com.claw.common;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class BusinessExceptionTest {

    @Test
    void constructor_withErrorCode() {
        BusinessException ex = new BusinessException(ErrorCode.BAD_REQUEST);
        assertEquals(ErrorCode.BAD_REQUEST, ex.getErrorCode());
        assertEquals("请求参数错误", ex.getMessage());
    }

    @Test
    void constructor_withErrorCodeAndMessage() {
        BusinessException ex = new BusinessException(ErrorCode.NOT_FOUND, "用户不存在");
        assertEquals(ErrorCode.NOT_FOUND, ex.getErrorCode());
        assertEquals("用户不存在", ex.getMessage());
    }

    @Test
    void constructor_withErrorCodeAndCause() {
        RuntimeException cause = new RuntimeException("原始错误");
        BusinessException ex = new BusinessException(ErrorCode.INTERNAL_ERROR, cause);
        assertEquals(ErrorCode.INTERNAL_ERROR, ex.getErrorCode());
        assertEquals("服务器内部错误", ex.getMessage());
        assertEquals(cause, ex.getCause());
    }

    @Test
    void getErrorCode_returnsCorrectCode() {
        BusinessException ex = new BusinessException(ErrorCode.UNAUTHORIZED);
        assertEquals(401, ex.getErrorCode().getCode());
    }

    @Test
    void isRuntimeException() {
        BusinessException ex = new BusinessException(ErrorCode.BAD_REQUEST);
        assertInstanceOf(RuntimeException.class, ex);
    }
}
