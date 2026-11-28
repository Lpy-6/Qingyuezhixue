package com.qingyue.zhixue.modules.system.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import com.baomidou.mybatisplus.annotation.Version;
import lombok.Data;

import java.time.LocalDateTime;

/** 后台用户（scripts/sql/schema.sql · admin_user；登录仅用户名，D3-1） */
@Data
@TableName("admin_user")
public class AdminUser {

    @TableId(type = IdType.AUTO)
    private Long id;

    /** 用户名（唯一登录凭证） */
    private String username;

    private String passwordHash;

    /** 手机号（资料/筛选/展示用，不作登录凭证） */
    private String mobile;

    private String email;

    /** 角色 → role.id（单角色） */
    private Long roleId;

    /** 状态：1 启用 / 0 禁用 */
    private Integer status;

    /** 内置超级管理员：0 否 / 1 是（唯一、不可删、不可改角色） */
    private Integer isBuiltin;

    private LocalDateTime lastLoginAt;

    @Version
    private Integer version;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    /** 逻辑删除：0 未删除 / 删除时置为行 id（D3-4） */
    @TableLogic
    private Long deleteFlag;
}