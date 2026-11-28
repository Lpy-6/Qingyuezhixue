package com.qingyue.zhixue.modules.interview.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * 模板维度权重（scripts/sql/schema.sql · interview_template_dimension；无 delete_flag，D3-5）。
 * 至少 1 个维度、权重合计不限（抽题/打分时归一化，结论 10）；模板编辑=全量覆盖（物理删旧插新）。
 */
@Data
@TableName("interview_template_dimension")
public class InterviewTemplateDimension {

    @TableId(type = IdType.AUTO)
    private Long id;

    /** 模板 → interview_template.id */
    private Long templateId;

    /** 维度 → capability_dimension.id */
    private Long dimensionId;

    /** 原始权重（>0；非法 30014） */
    private BigDecimal weight;

    private LocalDateTime createdAt;
}
