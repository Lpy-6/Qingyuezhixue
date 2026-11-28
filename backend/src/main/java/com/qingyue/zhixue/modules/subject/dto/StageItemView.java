package com.qingyue.zhixue.modules.subject.dto;

/** 学科卡片内的阶段行（A-S02 含状态；questionCount 供删除阻断提示） */
public record StageItemView(
        Long id,
        Long subjectId,
        String name,
        String icon,
        Integer sortOrder,
        Integer status,
        Integer version,
        long questionCount
) {
}
