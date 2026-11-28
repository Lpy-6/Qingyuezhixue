package com.qingyue.zhixue.modules.system.dto;

import java.time.LocalDateTime;

/** 操作日志列表/详情视图（A-G01/A-G02） */
public record OperationLogView(
        Long id,
        Long userId,
        String username,
        String action,
        String targetType,
        String targetName,
        String detail,
        String ip,
        LocalDateTime createdAt
) {
}