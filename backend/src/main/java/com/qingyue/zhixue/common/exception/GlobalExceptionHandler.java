package com.qingyue.zhixue.common.exception;

import com.qingyue.zhixue.common.enums.ErrorCode;
import com.qingyue.zhixue.common.response.R;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.servlet.resource.NoResourceFoundException;

import java.util.LinkedHashMap;
import java.util.Map;

/**
 * 全局异常处理：真实 HTTP 状态码 + 业务错误码（需求 16.1/16.2）。
 * 错误响应不回堆栈等内部细节（D10）。
 */
@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(BizException.class)
    public ResponseEntity<R<Object>> handleBiz(BizException e) {
        R<Object> body;
        if (e.getFileErrors() != null) {
            body = R.failImport(e.getErrorCode().getCode(), e.getMessage(), e.getFileErrors());
        } else if (e.getData() != null) {
            body = R.failWith(e.getErrorCode().getCode(), e.getMessage(), e.getData());
        } else {
            body = R.fail(e.getErrorCode().getCode(), e.getMessage(), e.getFieldErrors());
        }
        return ResponseEntity.status(e.getErrorCode().getHttpStatus()).body(body);
    }

    /** 参数校验失败：字段级全量返回（需求 16.1） */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<R<Void>> handleValid(MethodArgumentNotValidException e) {
        Map<String, String> fieldErrors = new LinkedHashMap<>();
        for (FieldError fe : e.getBindingResult().getFieldErrors()) {
            fieldErrors.putIfAbsent(fe.getField(), fe.getDefaultMessage());
        }
        return ResponseEntity
                .status(ErrorCode.PARAM_INVALID.getHttpStatus())
                .body(R.fail(ErrorCode.PARAM_INVALID.getCode(), ErrorCode.PARAM_INVALID.getMessage(), fieldErrors));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<R<Void>> handleNotReadable(HttpMessageNotReadableException e) {
        return build(ErrorCode.MALFORMED_BODY);
    }

    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<R<Void>> handleAuth(AuthenticationException e) {
        return build(ErrorCode.UNAUTHORIZED);
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<R<Void>> handleDenied(AccessDeniedException e) {
        return build(ErrorCode.FORBIDDEN);
    }

    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<R<Void>> handleNoResource(NoResourceFoundException e) {
        return build(ErrorCode.NOT_FOUND);
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<R<Void>> handleUnknown(Exception e) {
        log.error("unhandled exception", e);
        return build(ErrorCode.INTERNAL_ERROR);
    }

    private ResponseEntity<R<Void>> build(ErrorCode code) {
        return ResponseEntity.status(code.getHttpStatus())
                .body(R.fail(code.getCode(), code.getMessage()));
    }
}
