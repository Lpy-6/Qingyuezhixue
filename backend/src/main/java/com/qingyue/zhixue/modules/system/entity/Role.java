package com.qingyue.zhixue.modules.system.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/** 角色（scripts/sql/schema.sql · role；四预置角色不可删） */
@Data
@TableName("role")
public class Role {

    @TableId(type = IdType.AUTO)
    private Long id;

    private String name;

    /** 角色编码（唯一；super_admin 为内置超管） */
    private String code;

    private String description;

    /** 预置角色：0 否 / 1 是（不可删） */
    private Integer isPreset;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    /** 逻辑删除：0 未删除 / 删除时置为行 id（D3-4） */
    @TableLogic
    private Long deleteFlag;
}