package com.qingyue.zhixue.common.exception;

import com.qingyue.zhixue.common.enums.ErrorCode;
import com.qingyue.zhixue.common.response.FileItemError;
import lombok.Getter;

import java.util.List;
import java.util.Map;

/**
 * 业务异常：携带业务错误码与可选附加信息。
 * fieldErrors：参数校验失败（10000）字段级错误；fileErrors：导入校验失败（30005）行级错误；
 * data：阻断类错误（30007 等）随失败响应携带的引用计数等结构化信息（04 §2.3）。
 */
@Getter
public class BizException extends RuntimeException {

    private final ErrorCode errorCode;
    private final Map<String, String> fieldErrors;
    private final List<FileItemError> fileErrors;
    private final transient Object data;

    public BizException(ErrorCode errorCode) {
        this(errorCode, errorCode.getMessage());
    }

    public BizException(ErrorCode errorCode, String message) {
        this(errorCode, message, null, null, null);
    }

    public BizException(ErrorCode errorCode, String message, Map<String, String> fieldErrors) {
        this(errorCode, message, fieldErrors, null, null);
    }

    /** 失败响应携带结构化 data（如 30007 引用计数，供前端三态提示） */
    public static BizException withData(ErrorCode errorCode, String message, Object data) {
        return new BizException(errorCode, message, null, null, data);
    }

    /** 导入校验失败（30005）：行级错误全量返回（04 §2.3 fileErrors） */
    public static BizException importFailed(String message, List<FileItemError> fileErrors) {
        return new BizException(ErrorCode.IMPORT_CHECK_FAILED, message, null, fileErrors, null);
    }

    private BizException(ErrorCode errorCode, String message, Map<String, String> fieldErrors,
                         List<FileItemError> fileErrors, Object data) {
        super(message);
        this.errorCode = errorCode;
        this.fieldErrors = fieldErrors;
        this.fileErrors = fileErrors;
        this.data = data;
    }
}
