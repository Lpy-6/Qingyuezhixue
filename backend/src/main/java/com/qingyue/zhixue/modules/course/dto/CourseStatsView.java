package com.qingyue.zhixue.modules.course.dto;

/** 课程库统计卡（A-C01 / 原型 3 卡）：课程总数 / 总时长 / 关联学科数（其他学科不计入，结论 65）+ 孤课数 */
public record CourseStatsView(
        long courseCount,
        long totalDurationMinutes,
        long linkedSubjectCount,
        long orphanCount
) {
}
