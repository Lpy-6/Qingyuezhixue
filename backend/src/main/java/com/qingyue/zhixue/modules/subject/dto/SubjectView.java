package com.qingyue.zhixue.modules.subject.dto;

import java.util.List;

/** 学科卡片（A-S02）：基础信息 + 课程/路线/题目数 + 阶段列表 */
public record SubjectView(
        Long id,
        String name,
        String icon,
        String description,
        String themeColor,
        Integer sortOrder,
        Integer status,
        Integer version,
        long courseCount,
        long routeCount,
        long questionCount,
        List<StageItemView> stages
) {
}
