package com.qingyue.zhixue.modules.auth.controller;

import com.qingyue.zhixue.common.response.R;
import com.qingyue.zhixue.modules.auth.dto.AdminLoginRequest;
import com.qingyue.zhixue.modules.auth.dto.AdminLoginResult;
import com.qingyue.zhixue.modules.auth.service.AdminAuthService;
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
 * 管理端认证接口（04 §5.1，前缀 /api/admin/v1）。
 * 刷新/登出同时携带 Authorization 与 X-Refresh-Token，令牌不进 URL。
 */
@Tag(name = "管理端认证")
@RestController
@RequestMapping("/api/admin/v1/auth")
@RequiredArgsConstructor
public class AdminAuthController {

    private final AdminAuthService adminAuthService;

    @Operation(summary = "A-A01 后台登录", description = "username 支持用户名或手机号，成功签发管理端双令牌")
    @PostMapping("/login")
    public R<AdminLoginResult> login(@Valid @RequestBody AdminLoginRequest request) {
        return R.ok(adminAuthService.login(request));
    }

    @Operation(summary = "A-A02 刷新令牌", description = "轮换签发新双令牌，旧 refreshToken 立即失效")
    @PostMapping("/refresh")
    public R<AdminLoginResult> refresh(
            @RequestHeader(value = "X-Refresh-Token", required = false) String refreshToken) {
        return R.ok(adminAuthService.refresh(refreshToken));
    }

    @Operation(summary = "A-A03 登出", description = "access 进黑名单、refresh 失效；幂等")
    @PostMapping("/logout")
    public R<Void> logout(
            @RequestHeader(value = "Authorization", required = false) String authorization,
            @RequestHeader(value = "X-Refresh-Token", required = false) String refreshToken) {
        adminAuthService.logout(authorization, refreshToken);
        return R.ok();
    }
}