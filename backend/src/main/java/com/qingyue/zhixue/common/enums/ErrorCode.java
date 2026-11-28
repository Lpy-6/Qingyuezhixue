package com.qingyue.zhixue.common.enums;

import lombok.AllArgsConstructor;
import lombok.Getter;

/**
 * 业务错误码（docs/design/04.API接口设计.md 第 15 章）。
 * HTTP 状态码真实表达成功/失败，业务码表达失败原因。
 */
@Getter
@AllArgsConstructor
public enum ErrorCode {

    // ---- 1xxxx 通用 ----
    PARAM_INVALID(10000, 400, "参数校验失败"),
    UNAUTHORIZED(10001, 401, "未认证或凭证失效"),
    FORBIDDEN(10002, 403, "无权限"),
    NOT_FOUND(10003, 404, "资源不存在"),
    CONFLICT(10004, 409, "资源冲突或版本已变更，请刷新后重试"),
    RATE_LIMITED(10005, 429, "操作过于频繁，请稍后再试"),
    INTERNAL_ERROR(10006, 500, "服务器内部错误"),
    MALFORMED_BODY(10007, 400, "请求体格式错误"),
    FILE_INVALID(10008, 400, "文件类型或尺寸不符"),

    // ---- 2xxxx 学员端业务 ----
    MOBILE_OR_EMAIL_TAKEN(20001, 409, "手机号或邮箱已被占用"),
    VERIFY_CODE_INVALID(20002, 400, "验证码错误或已失效"),
    ACCOUNT_OR_PASSWORD_WRONG(20003, 400, "账号或密码错误"),
    ACCOUNT_LOCKED(20004, 423, "账号已临时锁定，请 5 分钟后再试"),
    ACCOUNT_DISABLED(20005, 403, "账号已禁用"),
    VERIFY_CODE_DAILY_LIMIT(20006, 429, "验证码每日发送次数已达上限"),
    INTERVIEW_QUOTA_EXHAUSTED(20007, 429, "今日面试次数已用完"),
    INTERVIEW_SESSION_NOT_FOUND(20008, 404, "面试会话不存在或已过期"),
    INTERVIEW_NOT_ENOUGH_QUESTIONS(20009, 409, "可出题数量不足，本场无法开始"),
    AI_SERVICE_UNAVAILABLE(20010, 503, "AI 服务暂不可用，请稍后重试"),
    WRONG_BOOK_TARGET_NOT_FOUND(20011, 404, "错题目标不存在"),
    SPECIAL_PRACTICE_EMPTY(20012, 404, "暂无可抽题目"),

    // ---- 3xxxx 管理端业务 ----
    NAME_TAKEN(30001, 409, "名称已存在"),
    ADMIN_MOBILE_TAKEN(30002, 409, "手机号已存在"),
    ROLE_HAS_USERS(30003, 409, "角色下存在用户，不可删除"),
    BUILT_IN_PROTECTED(30004, 409, "内置账号或超管角色不可操作"),
    IMPORT_CHECK_FAILED(30005, 400, "导入校验失败"),
    STATE_TRANSITION_NOT_ALLOWED(30006, 409, "状态流转不允许"),
    REFERENCED_NOT_DELETABLE(30007, 409, "存在关联内容，不可删除"),
    ADMIN_ACCOUNT_OR_PASSWORD_WRONG(30009, 400, "账号或密码错误"),
    ADMIN_ACCOUNT_LOCKED(30010, 423, "账号已临时锁定，请 5 分钟后再试"),
    ADMIN_ACCOUNT_DISABLED(30011, 403, "账号已禁用"),
    KNOWLEDGE_REFERENCED(30012, 409, "知识点节点已被引用，不可删除"),
    DIMENSION_REFERENCED(30013, 409, "维度已被模板使用，不可删除"),
    TEMPLATE_WEIGHT_INVALID(30014, 400, "模板维度权重非法");

    private final int code;
    private final int httpStatus;
    private final String message;
}
