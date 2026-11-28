package com.qingyue.zhixue.modules.course.dto;

import java.time.LocalDateTime;
import java.util.List;

/**
 * 课程列表/详情视图（A-C02）。
 * 多学科口径（2026-11-29 修订）：subjectIds/subjectNames 为全部关联学科（按提交顺序）；
 * subjectId/subjectName 保留为主学科（首个，null=其他学科）供兼容展示。
 */
public record CourseView(
        Long id,
        String name,
        String coverUrl,
        Integer durationMinutes,
        Long subjectId,
        String subjectName,
        List<Long> subjectIds,
        List<String> subjectNames,
        Integer source,
        String link,
        String bvid,
        Integer playCount,
        Integer version,
        long routeCount,
        List<String> referencedRouteNames,
        LocalDateTime createdAt
) {
}
