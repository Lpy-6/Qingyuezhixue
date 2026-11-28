package com.qingyue.zhixue.security;

import lombok.AllArgsConstructor;
import lombok.Data;

import java.util.Set;

/** 当前登录用户上下文载体（学员端 / 管理端通用）。 */
@Data
@AllArgsConstructor
public class LoginUser {

    /** 令牌域：portal / admin（需求 16.1 两套令牌互不通用） */
    public enum Domain {
        PORTAL, ADMIN
    }

    private Long userId;
    private Domain domain;
    /** 角色编码快照（管理端用于「仅超管」判定，如 super_admin）；学员端为 null */
    private String roleCode;
    /** 权限码集合（管理端登录时由角色权限树生成） */
    private Set<String> permissions;
}
