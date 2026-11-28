package com.qingyue.zhixue.modules.route.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import com.baomidou.mybatisplus.annotation.Version;
import lombok.Data;

import java.time.LocalDateTime;

/** 学习路线（scripts/sql/schema.sql · learning_route；独立实体，一学科可多条，结论 109） */
@Data
@TableName("learning_route")
public class LearningRoute {

    @TableId(type = IdType.AUTO)
    private Long id;

    private String name;

    /** 关联学科 → subject.id（必填单选） */
    private Long subjectId;

    /** 状态：1 启用 / 0 禁用（禁用后学员端不可见） */
    private Integer status;

    private String icon;

    /** 适合学历（E5） */
    private String targetEducation;

    /** 适合人群（路线头部展示） */
    private String audience;

    private String description;

    @Version
    private Integer version;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    /** 逻辑删除：0 未删除 / 删除时置为行 id（D3-4） */
    @TableLogic
    private Long deleteFlag;
}
