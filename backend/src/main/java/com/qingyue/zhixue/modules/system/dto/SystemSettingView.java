package com.qingyue.zhixue.modules.system.dto;

/** A-ST01 系统设置视图（后台框架渲染所需 4 项基本信息） */
public record SystemSettingView(
        String siteName,
        String siteDescription,
        String logoUrl,
        String defaultAvatar
) {
}