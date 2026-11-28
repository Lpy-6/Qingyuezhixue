package com.qingyue.zhixue.modules.auth.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

/** A-A01 后台登录参数：username 兼容用户名或手机号（2026-11-27 契约变更，D3-1 修订） */
@Data
public class AdminLoginRequest {

    @NotBlank(message = "请输入用户名或手机号")
    @Size(max = 50, message = "账号长度不能超过 50 位")
    private String username;

    @NotBlank(message = "请输入登录密码")
    @Size(max = 64, message = "密码长度不能超过 64 位")
    private String password;
}