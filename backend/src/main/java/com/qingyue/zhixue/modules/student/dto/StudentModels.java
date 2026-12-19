package com.qingyue.zhixue.modules.student.dto;

import java.time.LocalDateTime;
import java.util.List;

/** 学员管理视图 DTO 集合（04 §5.11，A-U01/A-U06/A-U07） */
public final class StudentModels {

    private StudentModels() {
    }

    /** A-U01 列表行：学习天数 / 刷题数 / 面试数（已生成报告场次） */
    public record ListItem(
            Long id,
            String nickname,
            String avatar,
            String mobileMasked,
            Integer status,
            LocalDateTime createdAt,
            long learnDays,
            long practiceCount,
            long interviewCount
    ) {
    }

    /** A-U06 学员详情：资料 + 学习统计 + 今日发起流水 */
    public record Detail(
            ProfileView profile,
            StatsView stats,
            TodayLaunchView todayLaunch
    ) {
    }

    /** 资料区（手机号脱敏展示） */
    public record ProfileView(
            Long id,
            String nickname,
            String avatar,
            Integer status,
            String mobileMasked,
            String email,
            Integer gender,
            String preferredSubjectName,
            LocalDateTime createdAt,
            LocalDateTime lastLoginAt
    ) {
    }

    /**
     * 学习统计（与学员端同源口径）：正确率按次数不去重（含重复练习），
     * 连续学习天数＝截至昨日连续每日至少一次有效作答的天数（结论 122）。
     */
    public record StatsView(
            long learnDays,
            long learnedCourseCount,
            long practiceCount,
            long correctCount,
            Double accuracyRate,
            long practiceDays,
            long streakDays,
            long interviewCount,
            long wrongPendingCount
    ) {
    }

    /** 今日发起流水（配额的唯一事实来源，结论 96） */
    public record TodayLaunchView(
            int launchedToday,
            int remainingToday,
            int dailyQuota,
            List<LaunchItem> launches
    ) {
    }

    /** 当日一条发起流水 */
    public record LaunchItem(
            LocalDateTime launchedAt,
            String subjectName,
            Integer difficulty,
            Integer questionCount,
            Integer status,
            LocalDateTime refundedAt
    ) {
    }

    /** A-U07 学员面试记录行 */
    public record InterviewItem(
            Long id,
            LocalDateTime startedAt,
            String subjectName,
            String templateName,
            Integer difficulty,
            Integer questionCount,
            Double overallScore,
            Integer scoreMode,
            boolean hasReport
    ) {
    }

    /** A-U04 删除响应：确认提示所需统计（练习数 / 面试场数） */
    public record DeleteResult(long practiceCount, long interviewCount) {
    }
}
