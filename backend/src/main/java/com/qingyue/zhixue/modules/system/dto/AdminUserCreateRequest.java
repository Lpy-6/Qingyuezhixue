package com.qingyue.zhixue.modules.system.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Data;

/** A-M02 新增后台用户；角色下拉不含超管（防提权，后端双重校验） */
@Data
public class AdminUserCreateRequest {

    @NotBlank(message = "请输入用户名")
    @Size(max = 50, message = "用户名不能超过 50 字")
    private String username;

    /** 手机号可空；填写时须为 11 位手机号 */
    @Pattern(regexp = "^$|1[3-9]\\d{9}", message = "手机号格式不正确")
    private String mobile;

    @Email(message = "邮箱格式不正确")
    @Size(max = 100, message = "邮箱不能超过 100 字")
    private String email;

    @NotNull(message = "请选择角色")
    private Long roleId;

    @NotBlank(message = "请输入登录密码")
    @Size(min = 6, max = 20, message = "密码须为 6~20 位")
    private String password;

    /** 状态：1 启用 / 0 禁用，默认启用 */
    private Integer status;
}