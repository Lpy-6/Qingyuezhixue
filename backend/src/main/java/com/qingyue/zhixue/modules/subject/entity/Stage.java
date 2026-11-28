package com.qingyue.zhixue.modules.subject.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import com.baomidou.mybatisplus.annotation.Version;
import lombok.Data;

import java.time.LocalDateTime;

/** 阶段（scripts/sql/schema.sql · stage；学科内严格有序，题目唯一挂载点） */
@Data
@TableName("stage")
public class Stage {

    @TableId(type = IdType.AUTO)
    private Long id;

    /** 所属学科 → subject.id */
    private Long subjectId;

    private String name;

    /** 图标（留空使用默认） */
    private String icon;

    /** 学科内排序号（上移/下移交换相邻值） */
    private Integer sortOrder;

    /** 状态：1 启用 / 0 禁用（禁用只影响学员端可见性，不改历史作答） */
    private Integer status;

    @Version
    private Integer version;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    /** 逻辑删除：0 未删除 / 删除时置为行 id（D3-4） */
    @TableLogic
    private Long deleteFlag;
}
