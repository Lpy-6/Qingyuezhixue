package com.qingyue.zhixue.modules.course.dto;

import com.alibaba.excel.annotation.ExcelProperty;
import com.qingyue.zhixue.common.response.FileItemError;
import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.List;

/**
 * 课程批量导入（A-C06/A-C07）两段式载体。
 * 2026-11-29 契约修订：导入格式由粘贴文本改为 Excel 文件上传，
 * 列：课程名称 / 所属学科 / 来源 / 时长（分钟）/ BV号 / 封面；
 * 所属学科支持逗号分隔多学科（首个=主学科）；BV 号直接落库，B 站链接由 BV 号构造。
 */
public final class CourseImportModels {

    private CourseImportModels() {
    }

    /** A-C07 请求体：预览一次性 token（30 分钟绑定操作人） */
    @Data
    public static class ConfirmRequest {
        @NotNull(message = "previewToken 不能为空")
        private String previewToken;
    }

    /** 解析后的有效行（含警告行：学科未命中词表的部分归「其他学科」并计警告） */
    public record ImportRow(
            int row,
            String name,
            Integer durationMinutes,
            Long primarySubjectId,
            List<Long> subjectIds,
            List<String> subjectNames,
            Integer source,
            String bvid,
            String link,
            String coverUrl,
            String warning
    ) {
    }

    /** A-C06 响应：有效行（含警告）+ 无效行 + 预览 token */
    public record PreviewResult(
            int totalRows,
            List<ImportRow> validRows,
            long warningCount,
            List<FileItemError> invalidRows,
            String previewToken
    ) {
    }

    /** Excel 行原始结构（中文表头映射；同时用作导入模板列定义） */
    @Data
    public static class ExcelRow {

        @ExcelProperty("课程名称")
        private String name;

        @ExcelProperty("所属学科")
        private String subjects;

        @ExcelProperty("来源")
        private String source;

        @ExcelProperty("时长（分钟）")
        private String durationMinutes;

        @ExcelProperty("BV号")
        private String bvid;

        @ExcelProperty("封面")
        private String coverUrl;
    }

    /** Redis 预览载荷：绑定操作人（04 §2.13） */
    public record ImportPayload(Long operatorId, List<ImportRow> rows) {
    }
}
