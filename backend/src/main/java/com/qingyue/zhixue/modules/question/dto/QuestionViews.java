package com.qingyue.zhixue.modules.question.dto;

import java.time.LocalDateTime;
import java.util.List;

/** 题库视图 DTO 集合（A-Q01/A-Q02/A-Q03） */
public final class QuestionViews {

    private QuestionViews() {
    }

    /** A-Q01 统计卡 7 */
    public record StatsView(
            long total,
            long published,
            long pendingReview,
            long singleCount,
            long multipleCount,
            long judgeCount,
            long essayCount
    ) {
    }

    /** A-Q02 列表行 */
    public record ListItem(
            Long id,
            String content,
            Long stageId,
            String stageName,
            String subjectName,
            Integer type,
            Integer difficulty,
            Integer status,
            String tags,
            LocalDateTime createdAt
    ) {
    }

    /** A-Q03 详情（含答题统计，分子分母可展开，11.2；默认排除已删学员 D3-9） */
    public record Detail(
            Long id,
            Long stageId,
            String stageName,
            String subjectName,
            Integer type,
            Integer difficulty,
            String content,
            List<OptionItem> options,
            String correctAnswer,
            String answer,
            List<String> scoringPoints,
            String analysis,
            String tags,
            List<KnowledgeNodeRef> knowledgeNodes,
            Integer status,
            String rejectReason,
            Integer version,
            AnswerStats answerStats
    ) {
    }

    public record OptionItem(String key, String text, Integer isCorrect) {
    }

    public record KnowledgeNodeRef(Long id, String name, Long parentId, String parentName) {
    }

    /** 答题统计：count/accuracyRate 附分子分母（11.2） */
    public record AnswerStats(long answerCount, long correctCount, Double accuracyRate) {
    }
}
