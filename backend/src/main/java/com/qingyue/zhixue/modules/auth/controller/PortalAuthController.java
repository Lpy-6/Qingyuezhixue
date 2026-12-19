package com.qingyue.zhixue.modules.auth.controller;

import com.qingyue.zhixue.common.response.R;
import com.qingyue.zhixue.common.util.IpUtils;
import com.qingyue.zhixue.modules.auth.dto.PortalAuthDtos;
import com.qingyue.zhixue.modules.auth.service.PortalAuthService;
import com.qingyue.zhixue.security.CurrentUserContext;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 学员端认证接口（04 §4.1，P-A01~P-A08，前缀 /api/portal/v1/auth）。
 * /auth/** 整体 permitAll，需要登录态的「改绑旧号验证码」由服务内校验当前用户。
 */
@Tag(name = "学员端认证")
@RestController
@RequestMapping("/api/portal/v1/auth")
@RequiredArgsConstructor
public class PortalAuthController {

    private final PortalAuthService portalAuthService;

    @Operation(summary = "P-A01 发送短信验证码", description = "type=register|login|reset|rebind_old|rebind_new；60s 冷却，每日 ≤10 次")
    @PostMapping("/sms-code")
    public R<PortalAuthDtos.SmsCodeResult> sendSmsCode(@Valid @RequestBody PortalAuthDtos.SmsCodeRequest request) {
        return R.ok(portalAuthService.sendSmsCode(request, CurrentUserContext.getUserId()));
    }

    @Operation(summary = "P-A02 注册", description = "校验协议勾选与短信验证码，注册成功即签发双令牌")
    @PostMapping("/register")
    public R<PortalAuthDtos.PortalLoginResult> register(@Valid @RequestBody PortalAuthDtos.RegisterRequest request) {
        return R.ok(portalAuthService.register(request, IpUtils.clientIp()));
    }

    @Operation(summary = "P-A03 密码登录", description = "账号支持手机号或邮箱，连续 5 次错误锁定 5 分钟")
    @PostMapping("/login/password")
    public R<PortalAuthDtos.PortalLoginResult> loginPassword(
            @Valid @RequestBody PortalAuthDtos.PasswordLoginRequest request) {
        return R.ok(portalAuthService.loginPassword(request, IpUtils.clientIp()));
    }

    @Operation(summary = "P-A04 验证码登录", description = "未注册手机号与验证码错误统一返回 20003")
    @PostMapping("/login/sms")
    public R<PortalAuthDtos.PortalLoginResult> loginSms(@Valid @RequestBody PortalAuthDtos.SmsLoginRequest request) {
        return R.ok(portalAuthService.loginSms(request, IpUtils.clientIp()));
    }

    @Operation(summary = "P-A05 找回密码·验证", description = "校验手机号与验证码，通过后发放一次性重置令牌")
    @PostMapping("/reset/verify")
    public R<PortalAuthDtos.ResetVerifyResult> resetVerify(
            @Valid @RequestBody PortalAuthDtos.ResetVerifyRequest request) {
        return R.ok(portalAuthService.resetVerify(request, IpUtils.clientIp()));
    }

    @Operation(summary = "P-A06 找回密码·重置", description = "使用一次性重置令牌设置新密码，成功后该账号全部旧令牌失效")
    @PostMapping("/reset")
    public R<Void> resetPassword(@Valid @RequestBody PortalAuthDtos.ResetPasswordRequest request) {
        portalAuthService.resetPassword(request);
        return R.ok();
    }

    @Operation(summary = "P-A07 刷新令牌", description = "X-Refresh-Token 轮换签发新双令牌，旧 refresh 立即失效")
    @PostMapping("/refresh")
    public R<PortalAuthDtos.PortalLoginResult> refresh(
            @RequestHeader(value = "X-Refresh-Token", required = false) String refreshToken) {
        return R.ok(portalAuthService.refresh(refreshToken));
    }

    @Operation(summary = "P-A08 登出", description = "access 进黑名单、refresh 失效；幂等")
    @PostMapping("/logout")
    public R<Void> logout(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Refresh-Token", required = false) String refreshToken) {
        portalAuthService.logout(authorization, refreshToken);
        return R.ok();
    }
}