package com.qingyue.zhixue.common.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.Map;

/**
 * 统一响应体（docs/rules/api-rules.md 第 4 节）：
 * code=0 表示业务成功；非 0 为业务错误码（1xxxx/2xxxx/3xxxx），与真实 HTTP 状态码分离。
 * fieldErrors：参数校验失败（10000）字段级错误；fileErrors：导入校验失败（30005）行级错误。
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
public class R<T> {

    public static final int SUCCESS_CODE = 0;

    private int code;
    private String message;
    private T data;

    /** 参数校验失败（10000）时的字段级全量错误 */
    private Map<String, String> fieldErrors;

    /** 批量导入校验失败（30005）时的行级错误（04 §2.3） */
    private List<FileItemError> fileErrors;

    public static <T> R<T> ok() {
        return new R<>(SUCCESS_CODE, "success", null, null, null);
    }

    public static <T> R<T> ok(T data) {
        return new R<>(SUCCESS_CODE, "success", data, null, null);
    }

    public static <T> R<T> fail(int code, String message) {
        return new R<>(code, message, null, null, null);
    }

    public static <T> R<T> fail(int code, String message, Map<String, String> fieldErrors) {
        return new R<>(code, message, null, fieldErrors, null);
    }

    /** 失败响应携带结构化 data（如 30007 引用计数） */
    public static <T> R<T> failWith(int code, String message, T data) {
        return new R<>(code, message, data, null, null);
    }

    /** 导入校验失败（30005）：行级错误 */
    public static <T> R<T> failImport(int code, String message, List<FileItemError> fileErrors) {
        return new R<>(code, message, null, null, fileErrors);
    }
}
