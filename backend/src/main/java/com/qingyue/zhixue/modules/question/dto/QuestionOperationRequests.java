package com.qingyue.zhixue.modules.question.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.util.List;

/** 题库操作类请求（A-Q07/A-Q08/A-Q10/A-Q11/A-K05） */
public final class QuestionOperationRequests {

    private QuestionOperationRequests() {
    }

    /** A-Q07 审核：通过 → 已上架（清驳回原因）；不通过 → 已驳回（原因必填 ≤255） */
    @Data
    public static class AuditRequest {
        @NotNull(message = "pass 不能为空")
        private Boolean pass;

        @Size(max = 255, message = "驳回原因不能超过 255 字")
        private String rejectReason;
    }

    /** A-Q08 上架/下架：action = on | off */
    @Data
    public static class StatusActionRequest {
        @NotBlank(message = "action 不能为空")
        private String action;
    }

    /** A-Q10 批量上架/下架（全量校验，任一非法流转 → 30006 整体不执行） */
    @Data
    public static class BatchStatusRequest {
        @NotEmpty(message = "ids 不能为空")
        private List<Long> ids;

        @NotBlank(message = "action 不能为空")
        private String action;
    }

    /** A-Q11 批量删除 */
    @Data
    public static class BatchDeleteRequest {
        @NotEmpty(message = "ids 不能为空")
        private List<Long> ids;
    }

    /** A-K05 题目批量设知识点（覆盖式重建每题关联，10.9） */
    @Data
    public static class BatchKnowledgeRequest {
        @NotEmpty(message = "questionIds 不能为空")
        private List<Long> questionIds;

        @NotEmpty(message = "knowledgeNodeIds 不能为空")
        @Size(max = 3, message = "知识点须为 1–3 个")
        private List<Long> knowledgeNodeIds;
    }

    /** A-Q13 导入确认（凭 30 分钟预览 token） */
    @Data
    public static class ImportConfirmRequest {
        @NotBlank(message = "previewToken 不能为空")
        private String previewToken;
    }
}
