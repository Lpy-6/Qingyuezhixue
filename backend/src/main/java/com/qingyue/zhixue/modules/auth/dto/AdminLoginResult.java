package com.qingyue.zhixue.modules.auth.dto;

import java.util.List;

/**
 * 管理端双令牌（aud: admin）：accessToken 2h + refreshToken 14d（04 §2.2）。
 * permissions/roleCode 供前端按权限码渲染菜单与按钮（结论 110）；修改角色权限后重新登录生效。
 */
public record AdminLoginResult(
        String accessToken,
        String refreshToken,
        List<String> permissions,
        String roleCode
) {
}