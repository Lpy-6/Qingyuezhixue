package com.qingyue.zhixue.modules.system.dto;

import java.time.LocalDateTime;

/** 后台用户列表/详情视图（A-M01/A-M08） */
public record AdminUserView(
        Long id,
        String username,
        String mobile,
        String email,
        Long roleId,
        String roleName,
        String roleCode,
        Integer status,
        Integer isBuiltin,
        LocalDateTime lastLoginAt,
        LocalDateTime createdAt
) {
}