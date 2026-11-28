package com.qingyue.zhixue.modules.subject.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * 阶段新增/编辑请求（A-S07/A-S08）。
 * 提交哪些字段即更新哪些字段；version 用于乐观锁（D4-14）。
 */
@Data
public class StageSaveRequest {

    @NotBlank(message = "阶段名称不能为空")
    @Size(max = 50, message = "阶段名称不能超过 50 字")
    private String name;

    /** 图标（留空使用默认） */
    @Size(max = 50, message = "图标不能超过 50 字")
    private String icon;

    private Integer sortOrder;

    private Integer status;

    private Integer version;
}
