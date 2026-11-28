package com.qingyue.zhixue.modules.subject.dto;

/** 学科管理统计卡（A-S01 / 原型 E9）：4 张卡 */
public record SubjectStatsView(
        long totalSubjects,
        long subjectsWithStages,
        long totalStages,
        long totalQuestions
) {
}
