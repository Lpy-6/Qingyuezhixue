package com.qingyue.zhixue.modules.knowledge.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

/** 知识点树模块 DTO（A-K01~A-K04） */
public final class KnowledgeModels {

    private KnowledgeModels() {
    }

    /** 节点新增请求（A-K02）：parentId 为空=一级分类 */
    @Data
    public static class CreateRequest {
        @NotNull(message = "subjectId 不能为空")
        private Long subjectId;

        /** 空=一级分类；非空须为同学科的一级分类 id */
        private Long parentId;

        @NotBlank(message = "名称不能为空")
        @Size(max = 50, message = "名称不能超过 50 字")
        private String name;

        private Integer sortOrder;
    }

    /** 节点编辑请求（A-K03）：仅名称/排序；不提供删除接口（D4-11） */
    @Data
    public static class UpdateRequest {
        @Size(max = 50, message = "名称不能超过 50 字")
        private String name;

        private Integer sortOrder;

        private Integer version;
    }

    /** 节点视图（A-K01 两级树扁平返回；一级分类的计数为子节点聚合） */
    public record NodeView(
            Long id,
            Long parentId,
            String name,
            Integer sortOrder,
            Integer status,
            Integer version,
            long questionCount,
            long interviewQuestionCount
    ) {
    }

    /** A-K02 响应：节点 + 规模超限提示（结论 104：只提示不拦截） */
    public record CreateResult(NodeView node, String scaleWarning) {
    }
}
