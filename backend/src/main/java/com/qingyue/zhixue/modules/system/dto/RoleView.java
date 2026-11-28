package com.qingyue.zhixue.modules.system.dto;

import java.util.List;

/** 角色卡片视图（A-L01）：名称/编码/用户数/描述/权限标签 */
public record RoleView(
        Long id,
        String name,
        String code,
        String description,
        Integer isPreset,
        long userCount,
        long permissionCount,
        List<String> permissionGroups
) {
}