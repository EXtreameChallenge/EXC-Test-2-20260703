package com.claw.handler;

import com.claw.common.BusinessException;
import com.claw.common.ErrorCode;
import com.claw.common.Result;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.ConstraintViolationException;
import java.util.stream.Collectors;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.support.DefaultMessageSourceResolvable;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.servlet.resource.NoResourceFoundException;

@RestControllerAdvice
public class GlobalExceptionHandler {
    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    @ExceptionHandler(value={BusinessException.class})
    public Result<Void> handleBusinessException(BusinessException e, jakarta.servlet.http.HttpServletResponse response) {
        log.warn("Business exception: code={}, message={}", e.getErrorCode().getCode(), e.getMessage());
        int httpStatus = resolveHttpStatus(e.getErrorCode());
        response.setStatus(httpStatus);
        return Result.error(e.getErrorCode(), e.getMessage());
    }

    private int resolveHttpStatus(ErrorCode code) {
        return switch (code) {
            case UNAUTHORIZED, TOKEN_EXPIRED, TOKEN_INVALID, REFRESH_TOKEN_EXPIRED, LOGIN_FAILED ->
                    jakarta.servlet.http.HttpServletResponse.SC_UNAUTHORIZED;
            case FORBIDDEN -> jakarta.servlet.http.HttpServletResponse.SC_FORBIDDEN;
            case NOT_FOUND -> jakarta.servlet.http.HttpServletResponse.SC_NOT_FOUND;
            case CONFLICT, USERNAME_EXISTS, VEHICLE_NOT_AVAILABLE, VEHICLE_IN_DELIVERY,
                    TASK_STATUS_INVALID, TASK_CANNOT_DELETE, ALERT_ALREADY_CONFIRMED, ROLE_IN_USE ->
                    jakarta.servlet.http.HttpServletResponse.SC_CONFLICT;
            case BAD_REQUEST -> jakarta.servlet.http.HttpServletResponse.SC_BAD_REQUEST;
            case TOO_MANY_REQUESTS, LOGIN_RATE_LIMITED, REGISTER_RATE_LIMITED -> 429;
            default -> jakarta.servlet.http.HttpServletResponse.SC_INTERNAL_SERVER_ERROR;
        };
    }

    @ExceptionHandler(value={MethodArgumentNotValidException.class})
    @ResponseStatus(value=HttpStatus.BAD_REQUEST)
    public Result<Void> handleValidationException(MethodArgumentNotValidException e) {
        String message = e.getBindingResult().getFieldErrors().stream().map(DefaultMessageSourceResolvable::getDefaultMessage).collect(Collectors.joining("; "));
        log.warn("Validation error: {}", (Object)message);
        return Result.error(ErrorCode.BAD_REQUEST, message);
    }

    @ExceptionHandler(value={ConstraintViolationException.class})
    @ResponseStatus(value=HttpStatus.BAD_REQUEST)
    public Result<Void> handleConstraintViolation(ConstraintViolationException e) {
        String message = e.getConstraintViolations().stream().map(ConstraintViolation::getMessage).collect(Collectors.joining("; "));
        log.warn("Constraint violation: {}", (Object)message);
        return Result.error(ErrorCode.BAD_REQUEST, message);
    }

    @ExceptionHandler(value={AccessDeniedException.class})
    @ResponseStatus(value=HttpStatus.FORBIDDEN)
    public Result<Void> handleAccessDenied(AccessDeniedException e) {
        log.warn("Access denied: {}", (Object)e.getMessage());
        return Result.error(ErrorCode.FORBIDDEN);
    }

    @ExceptionHandler(value={NoResourceFoundException.class})
    @ResponseStatus(value=HttpStatus.NOT_FOUND)
    public Result<Void> handleNotFound(NoResourceFoundException e) {
        return Result.error(ErrorCode.NOT_FOUND);
    }

    @ExceptionHandler(value={org.springframework.web.multipart.MaxUploadSizeExceededException.class})
    @ResponseStatus(value=HttpStatus.BAD_REQUEST)
    public Result<Void> handleMaxUploadSize(org.springframework.web.multipart.MaxUploadSizeExceededException e) {
        log.warn("File upload too large: {}", e.getMessage());
        return Result.error(ErrorCode.BAD_REQUEST, "上传文件过大，请限制在10MB以内");
    }

    @ExceptionHandler(value={Exception.class})
    @ResponseStatus(value=HttpStatus.INTERNAL_SERVER_ERROR)
    public Result<Void> handleException(Exception e) {
        log.error("Unexpected error", (Throwable)e);
        return Result.error(ErrorCode.INTERNAL_ERROR);
    }
}
