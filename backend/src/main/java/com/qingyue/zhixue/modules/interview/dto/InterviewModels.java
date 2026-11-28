package com.qingyue.zhixue.modules.interview.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.math.BigDecimal;
import java.util.List;

/** 面试模板 + 维度字典 DTO 集合（A-TP01~A-TP06 / A-DIM01~A-DIM04） */
public final class InterviewModels {

    private InterviewModels() {
    }

    /** 模板新增/编辑请求（A-TP03/A-TP04）：≥1 个维度否则 30014；权重合计不限，服务端归一化 */
    @Data
    public static class TemplateSaveRequest {
        @NotBlank(message = "模板名称不能为空")
        @Size(max = 100, message = "模板名称不能超过 100 字")
        private String name;

        @NotNull(message = "关联学科不能为空")
        private Long subjectId;

        /** 空维度列表由服务层抛 30014（契约口径），此处仅校验元素合法性 */
        @Valid
        private List<DimensionWeight> dimensions;

        private Integer status;

        private Integer version;
    }

    @Data
    public static class DimensionWeight {
        @NotNull(message = "dimensionId 不能为空")
        private Long dimensionId;

        @NotNull(message = "weight 不能为空")
        private BigDecimal weight;
    }

    /** 模板列表行（A-TP01）：维度权重摘要 */
    public record TemplateListItem(
            Long id,
            String name,
            Long subjectId,
            String subjectName,
            Integer status,
            Integer version,
            List<DimensionWeightView> dimensions
    ) {
    }

    /** 模板详情（A-TP02）：维度权重明细 */
    public record TemplateDetail(
            Long id,
            String name,
            Long subjectId,
            String subjectName,
            Integer status,
            Integer version,
            List<DimensionWeightView> dimensions
    ) {
    }

    public record DimensionWeightView(Long dimensionId, String dimensionName, BigDecimal weight) {
    }

    /** 维度字典项（A-DIM01） */
    public record DimensionItem(
            Long id,
            String name,
            String description,
            Integer sortOrder,
            Integer status,
            Integer version,
            long templateCount
    ) {
    }

    /** 维度新增/编辑请求（A-DIM02/A-DIM03）：新增随 dimension:edit 权限承载 */
    @Data
    public static class DimensionSaveRequest {
        @NotBlank(message = "维度名称不能为空")
        @Size(max = 50, message = "维度名称不能超过 50 字")
        private String name;

        @Size(max = 255, message = "说明不能超过 255 字")
        private String description;

        private Integer sortOrder;

        private Integer version;
    }
}
