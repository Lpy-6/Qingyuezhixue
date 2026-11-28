package com.qingyue.zhixue.modules.system.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

/** A-M03 编辑后台用户（用户名不可改；内置超管角色只读 → 30004） */
@Data
public class AdminUserUpdateRequest {

    @Pattern(regexp = "^$|1[3-9]\\d{9}", message = "手机号格式不正确")
    private String mobile;

    @Email(message = "邮箱格式不正确")
    @Size(max = 100, message = "邮箱不能超过 100 字")
    private String email;

    private Long roleId;

    /** 状态：1 启用 / 0 禁用 */
    private Integer status;
}