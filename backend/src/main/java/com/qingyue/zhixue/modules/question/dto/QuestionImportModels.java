package com.qingyue.zhixue.modules.question.dto;

import com.alibaba.excel.annotation.ExcelProperty;
import com.qingyue.zhixue.common.response.FileItemError;
import lombok.Data;

import java.util.List;

/**
 * 题库 Excel 导入（A-Q12/A-Q13）两段式载体。
 * 表头：题目 / 阶段 / 类型 / 难度 / 选项A~D / 正确答案 / 解析 / 得分点（简答必填，≥2，换行或；分隔）/ 知识点（可选，逗号分隔，轻悦扩展）。
 */
public final class QuestionImportModels {

    private QuestionImportModels() {
    }

    /** 解析后的有效行（入库状态=3 待审核） */
    public record ImportRow(
            int row,
            Long stageId,
            String stageName,
            Integer type,
            Integer difficulty,
            String content,
            List<OptionPayload> options,
            String answer,
            String analysis,
            List<Long> knowledgeNodeIds,
            List<String> scoringPoints
    ) {
    }

    public record OptionPayload(String key, String text, boolean isCorrect) {
    }

    /** A-Q12 响应：预览摘要 + token */
    public record PreviewResult(
            int totalRows,
            int validCount,
            int invalidCount,
            List<ImportRow> validRows,
            List<FileItemError> invalidRows,
            String previewToken
    ) {
    }

    /** Redis 预览载荷（绑定操作人，04 §2.13） */
    public record ImportPayload(Long operatorId, List<ImportRow> rows) {
    }

    /** Excel 行原始结构（easyexcel 中文表头映射；同时用作导入模板列定义） */
    @Data
    public static class ExcelRow {

        @ExcelProperty("题目")
        private String content;

        @ExcelProperty("阶段")
        private String stage;

        @ExcelProperty("类型")
        private String type;

        @ExcelProperty("难度")
        private String difficulty;

        @ExcelProperty("选项A")
        private String optionA;

        @ExcelProperty("选项B")
        private String optionB;

        @ExcelProperty("选项C")
        private String optionC;

        @ExcelProperty("选项D")
        private String optionD;

        @ExcelProperty("正确答案")
        private String correctAnswer;

        @ExcelProperty("解析")
        private String analysis;

        /** 简答题得分点：换行或分号分隔，≥2 个；选择题可留空 */
        @ExcelProperty("得分点")
        private String scoringPoints;

        @ExcelProperty("知识点")
        private String knowledgePoints;
    }
}
