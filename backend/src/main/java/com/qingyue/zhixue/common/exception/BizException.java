package com.qingyue.zhixue.common.exception;

import com.qingyue.zhixue.common.enums.ErrorCode;
import lombok.Getter;

import java.util.Map;

/** 业务异常：携带业务错误码与可选字段级错误信息。 */
@Getter
public class BizException extends RuntimeException {

    private final ErrorCode errorCode;
    private final Map<String, String> fieldErrors;

    public BizException(ErrorCode errorCode) {
        super(errorCode.getMessage());
        this.errorCode = errorCode;
        this.fieldErrors = null;
    }

    public BizException(ErrorCode errorCode, String message) {
        super(message);
        this.errorCode = errorCode;
        this.fieldErrors = null;
    }

    public BizException(ErrorCode errorCode, String message, Map<String, String> fieldErrors) {
        super(message);
        this.errorCode = errorCode;
        this.fieldErrors = fieldErrors;
    }
}
