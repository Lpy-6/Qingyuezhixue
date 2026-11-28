package com.qingyue.zhixue.modules.subject.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

/**
 * 学科新增/编辑请求（A-S03/A-S04）。
 * 提交哪些字段即更新哪些字段（04 §2.1 PUT 语义）；version 用于乐观锁（D4-14）。
 */
@Data
public class SubjectSaveRequest {

    @NotBlank(message = "学科名称不能为空")
    @Size(max = 50, message = "学科名称不能超过 50 字")
    private String name;

    @NotBlank(message = "图标不能为空")
    @Size(max = 50, message = "图标不能超过 50 字")
    private String icon;

    @NotBlank(message = "描述不能为空")
    @Size(max = 255, message = "描述不能超过 255 字")
    private String description;

    /** 预置色板主题色，#RRGGBB；缺省走默认色 */
    @Pattern(regexp = "^#[0-9a-fA-F]{6}$", message = "主题色须为 #RRGGBB 格式")
    private String themeColor;

    private Integer sortOrder;

    private Integer status;

    private Integer version;
}
