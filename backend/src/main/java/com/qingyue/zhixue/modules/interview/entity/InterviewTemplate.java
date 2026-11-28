package com.qingyue.zhixue.modules.interview.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import com.baomidou.mybatisplus.annotation.Version;
import lombok.Data;

import java.time.LocalDateTime;

/** 面试模板（scripts/sql/schema.sql · interview_template；每方向至少 1 套，结论 10；关联学科+维度权重归一化） */
@Data
@TableName("interview_template")
public class InterviewTemplate {

    @TableId(type = IdType.AUTO)
    private Long id;

    /** 模板名称（报告头展示） */
    private String name;

    /** 关联学科 → subject.id */
    private Long subjectId;

    /** 状态：1 启用 / 0 停用（仅 1 套启用时配置页自动选中） */
    private Integer status;

    @Version
    private Integer version;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    /** 逻辑删除：被 interview_launch_log 引用阻断（D4-12）；历史记录靠 template_name 快照不受影响 */
    @TableLogic
    private Long deleteFlag;
}
