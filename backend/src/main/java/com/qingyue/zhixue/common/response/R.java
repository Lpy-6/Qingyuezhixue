package com.qingyue.zhixue.common.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

/**
 * 统一响应体（docs/rules/api-rules.md 第 4 节）：
 * code=0 表示业务成功；非 0 为业务错误码（1xxxx/2xxxx/3xxxx），与真实 HTTP 状态码分离。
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

    public static <T> R<T> ok() {
        return new R<>(SUCCESS_CODE, "success", null, null);
    }

    public static <T> R<T> ok(T data) {
        return new R<>(SUCCESS_CODE, "success", data, null);
    }

    public static <T> R<T> fail(int code, String message) {
        return new R<>(code, message, null, null);
    }

    public static <T> R<T> fail(int code, String message, Map<String, String> fieldErrors) {
        return new R<>(code, message, null, fieldErrors);
    }
}
