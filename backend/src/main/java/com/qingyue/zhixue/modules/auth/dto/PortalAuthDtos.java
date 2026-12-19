package com.qingyue.zhixue.modules.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/** 学员端认证请求/响应 DTO（04 §4.1，P-A01~P-A08） */
public final class PortalAuthDtos {

    private PortalAuthDtos() {
    }

    public record SmsCodeRequest(
            @NotBlank(message = "请输入手机号")
            // 兼容改绑旧号：个人中心仅持有脱敏号（138****8001），由服务端按当前登录用户解析真实号码
            @Pattern(regexp = "^1[3-9]\\d(\\d{4}|\\*{4})\\d{4}$", message = "手机号格式不正确")
            String mobile,
            @NotBlank(message = "请指定验证码用途")
            String type
    ) {
    }

    public record RegisterRequest(
            @NotBlank(message = "请输入手机号")
            @Pattern(regexp = "^1[3-9]\\d{9}$", message = "手机号格式不正确")
            String mobile,
            @NotBlank(message = "请输入验证码")
            @Pattern(regexp = "^\\d{6}$", message = "验证码为 6 位数字")
            String code,
            @NotBlank(message = "请设置密码")
            @Size(min = 6, max = 20, message = "密码长度为 6~20 位")
            String password,
            Boolean agreedProtocol
    ) {
    }

    public record PasswordLoginRequest(
            @NotBlank(message = "请输入手机号或邮箱")
            @Size(max = 100, message = "账号长度不能超过 100 位")
            String account,
            @NotBlank(message = "请输入登录密码")
            @Size(max = 64, message = "密码长度不能超过 64 位")
            String password,
            Boolean rememberMe
    ) {
    }

    public record SmsLoginRequest(
            @NotBlank(message = "请输入手机号")
            @Pattern(regexp = "^1[3-9]\\d{9}$", message = "手机号格式不正确")
            String mobile,
            @NotBlank(message = "请输入验证码")
            @Pattern(regexp = "^\\d{6}$", message = "验证码为 6 位数字")
            String code,
            Boolean rememberMe
    ) {
    }

    public record ResetVerifyRequest(
            @NotBlank(message = "请输入手机号")
            @Pattern(regexp = "^1[3-9]\\d{9}$", message = "手机号格式不正确")
            String mobile,
            @NotBlank(message = "请输入验证码")
            @Pattern(regexp = "^\\d{6}$", message = "验证码为 6 位数字")
            String code
    ) {
    }

    public record ResetPasswordRequest(
            @NotBlank(message = "重置令牌不能为空")
            String resetToken,
            @NotBlank(message = "请设置新密码")
            @Size(min = 6, max = 20, message = "新密码长度为 6~20 位")
            String newPassword
    ) {
    }

    /** 发送结果：devCode 仅在开发 mock 模式（app.sms.mock=true）下返回，供前端直接提示；生产为 null */
    public record SmsCodeResult(int expireSeconds, String devCode) {
    }

    public record ResetVerifyResult(String resetToken) {
    }

    /** 登录/注册/刷新响应：双令牌 + 头部展示所需昵称与头像 */
    public record PortalLoginResult(
            String accessToken,
            String refreshToken,
            String nickname,
            String avatar
    ) {
    }
}