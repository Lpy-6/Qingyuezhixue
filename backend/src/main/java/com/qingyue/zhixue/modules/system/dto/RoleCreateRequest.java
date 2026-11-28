package com.qingyue.zhixue.modules.system.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

/** A-L02 新增角色参数 */
@Data
public class RoleCreateRequest {

    @NotBlank(message = "请输入角色名称")
    @Size(max = 50, message = "角色名称不能超过 50 字")
    private String name;

    /** 角色编码唯一；仅字母数字与下划线 */
    @NotBlank(message = "请输入角色编码")
    @Size(max = 50, message = "角色编码不能超过 50 字")
    @jakarta.validation.constraints.Pattern(
            regexp = "[a-zA-Z][a-zA-Z0-9_]*",
            message = "角色编码须以字母开头，仅含字母、数字与下划线")
    private String code;

    @Size(max = 255, message = "描述不能超过 255 字")
    private String description;
}