package com.qingyue.zhixue.modules.subject.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import com.baomidou.mybatisplus.annotation.Version;
import lombok.Data;

import java.time.LocalDateTime;

/** 学科（scripts/sql/schema.sql · subject；9 个预置，可新增） */
@Data
@TableName("subject")
public class Subject {

    @TableId(type = IdType.AUTO)
    private Long id;

    private String name;

    /** 图标 Emoji */
    private String icon;

    private String description;

    /** 主题色（预置色板，如 #4f7cff） */
    private String themeColor;

    /** 排序号（越小越靠前，上移/下移交换相邻值） */
    private Integer sortOrder;

    /** 状态：1 启用 / 0 禁用 */
    private Integer status;

    @Version
    private Integer version;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    /** 逻辑删除：0 未删除 / 删除时置为行 id（D3-4） */
    @TableLogic
    private Long deleteFlag;
}
