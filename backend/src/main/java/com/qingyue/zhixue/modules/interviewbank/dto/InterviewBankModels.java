package com.qingyue.zhixue.modules.interviewbank.dto;

import com.alibaba.excel.annotation.ExcelProperty;
import com.qingyue.zhixue.common.response.FileItemError;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

/** 面试题库模块 DTO 集合（A-I01~A-I16） */
public final class InterviewBankModels {

    private InterviewBankModels() {
    }

    /** 面试题新增（A-I03）：source_type=1；status=1 启用 */
    @Data
    public static class SaveRequest {
        @NotNull(message = "面试方向不能为空")
        private Long subjectId;

        @NotBlank(message = "题干不能为空")
        private String content;

        private String referenceAnswer;

        private List<String> scoringPoints;

        /** 知识点 1–3 个（共用刷题知识点树，结论 22） */
        @Size(max = 3, message = "知识点最多 3 个")
        private List<Long> knowledgeNodeIds;

        /** 主题（词表外可录，NULL=未分类） */
        @Size(max = 50, message = "主题不能超过 50 字")
        private String topic;

        @Min(value = 1, message = "难度取值非法")
        @Max(value = 3, message = "难度取值非法")
        private Integer difficulty;

        @Size(max = 255, message = "标签不能超过 255 字")
        private String tags;

        private Integer version;
    }

    /** A-I16 批量删除 */
    @Data
    public static class BatchDeleteRequest {
        @NotEmpty(message = "ids 不能为空")
        private List<Long> ids;
    }

    /** 面试题列表行（A-I01） */
    public record ListItem(
            Long id,
            String content,
            Long subjectId,
            String subjectName,
            Integer sourceType,
            String sourceDocName,
            Integer difficulty,
            String topic,
            boolean offListTopic,
            List<String> knowledgeNodes,
            Integer status,
            LocalDateTime createdAt
    ) {
    }

    /** 面试题详情（A-I02） */
    public record Detail(
            Long id,
            Long subjectId,
            String subjectName,
            String content,
            String referenceAnswer,
            List<String> scoringPoints,
            List<KnowledgeNodeRef> knowledgeNodes,
            String topic,
            boolean offListTopic,
            Integer difficulty,
            String tags,
            Integer sourceType,
            String sourceDocName,
            Integer status,
            Integer version,
            LocalDateTime createdAt
    ) {
    }

    public record KnowledgeNodeRef(Long id, String name, Long parentId, String parentName) {
    }

    /** topic 词表项（A-I12：含 0 题主题与题目数） */
    public record TopicItem(
            Long id,
            String name,
            Integer sortOrder,
            Integer version,
            long questionCount,
            boolean offList
    ) {
    }

    /** topic 新增/编辑请求（A-I13） */
    @Data
    public static class TopicSaveRequest {
        @NotBlank(message = "主题名称不能为空")
        @Size(max = 50, message = "主题名称不能超过 50 字")
        private String name;

        private Integer sortOrder;

        private Integer version;
    }

    /** 全量主题下拉项（A-I15；id=null 表示「未分类」） */
    public record TopicOption(Long id, String name) {
    }

    /** Markdown 导入确认（A-I08）：统一指定归类属性；subjectId 必填（DB 非空列，Markdown 无方向列） */
    @Data
    public static class MarkdownConfirmRequest {
        @NotBlank(message = "previewToken 不能为空")
        private String previewToken;

        @NotNull(message = "面试方向不能为空")
        private Long subjectId;

        @Size(max = 50, message = "主题不能超过 50 字")
        private String topic;

        @Min(value = 1, message = "难度取值非法")
        @Max(value = 3, message = "难度取值非法")
        private Integer difficulty;

        @Size(max = 3, message = "知识点最多 3 个")
        private List<Long> knowledgeNodeIds;

        @Size(max = 255, message = "标签不能超过 255 字")
        private String tags;
    }

    /** Excel 导入确认（A-I10）：同 Markdown 统一归类模式 */
    @Data
    public static class ExcelConfirmRequest {
        @NotBlank(message = "previewToken 不能为空")
        private String previewToken;

        @Size(max = 50, message = "主题不能超过 50 字")
        private String topic;

        @Min(value = 1, message = "难度取值非法")
        @Max(value = 3, message = "难度取值非法")
        private Integer difficulty;

        @Size(max = 3, message = "知识点最多 3 个")
        private List<Long> knowledgeNodeIds;

        @Size(max = 255, message = "标签不能超过 255 字")
        private String tags;
    }

    /** Markdown/Excel 预览响应（A-I07/A-I09） */
    public record ImportPreviewResult(
            String fileName,
            long fileSize,
            int parsedCount,
            List<SampleItem> samples,
            String previewToken
    ) {
    }

    public record SampleItem(int row, String content, String referenceAnswer) {
    }

    /** 导入解析行（Redis 预览载荷） */
    public record ParsedQuestion(int row, String content, String referenceAnswer) {
    }

    public record ImportPayload(Long operatorId, String fileName, List<ParsedQuestion> questions) {
    }

    /** Excel 导入行原始结构（中文表头映射；同时用作导入模板） */
    @Data
    public static class ExcelRow {
        @ExcelProperty("方向")
        private String subject;

        @ExcelProperty("题干")
        private String content;

        @ExcelProperty("参考答案")
        private String referenceAnswer;

        @ExcelProperty("得分点")
        private String scoringPoints;

        @ExcelProperty("知识点")
        private String knowledgePoints;

        @ExcelProperty("主题")
        private String topic;

        @ExcelProperty("难度")
        private String difficulty;

        @ExcelProperty("标签")
        private String tags;
    }

    /** Excel 导入解析行（含行级校验结果） */
    public record ExcelParsedRow(
            int row,
            Long subjectId,
            String subjectName,
            String content,
            String referenceAnswer,
            List<String> scoringPoints,
            List<Long> knowledgeNodeIds,
            String topic,
            Integer difficulty,
            String tags
    ) {
    }

    /** Excel 预览结果（A-I09：行级错误 30005 + fileErrors；有效行走 confirm 统一归类或逐行归类） */
    public record ExcelPreviewResult(
            int totalRows,
            int validCount,
            int invalidCount,
            List<ExcelParsedRow> validRows,
            List<FileItemError> invalidRows,
            String previewToken
    ) {
    }

    /** Excel 导出明细行 */
    public static final class ExportRow {
        public ExportRow(Long id, String subjectName, String content, String referenceAnswer,
                         String scoringPoints, String knowledgeNodes, String topic,
                         String difficulty, String tags, String status) {
            this.id = id;
            this.subjectName = subjectName;
            this.content = content;
            this.referenceAnswer = referenceAnswer;
            this.scoringPoints = scoringPoints;
            this.knowledgeNodes = knowledgeNodes;
            this.topic = topic;
            this.difficulty = difficulty;
            this.tags = tags;
            this.status = status;
        }

        public Long getId() { return id; }
        public String getSubjectName() { return subjectName; }
        public String getContent() { return content; }
        public String getReferenceAnswer() { return referenceAnswer; }
        public String getScoringPoints() { return scoringPoints; }
        public String getKnowledgeNodes() { return knowledgeNodes; }
        public String getTopic() { return topic; }
        public String getDifficulty() { return difficulty; }
        public String getTags() { return tags; }
        public String getStatus() { return status; }

        private final Long id;
        private final String subjectName;
        private final String content;
        private final String referenceAnswer;
        private final String scoringPoints;
        private final String knowledgeNodes;
        private final String topic;
        private final String difficulty;
        private final String tags;
        private final String status;
    }
}
