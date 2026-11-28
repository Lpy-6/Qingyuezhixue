package com.qingyue.zhixue.modules.question.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 题目选项（scripts/sql/schema.sql · question_option）。
 * 判断/简答无选项行；多选正确项多行 is_correct=1；
 * 编辑=覆盖式重建：唯一键 (question_id, option_key) 不含 delete_flag，旧行物理删除后插入新行。
 */
@Data
@TableName("question_option")
public class QuestionOption {

    @TableId(type = IdType.AUTO)
    private Long id;

    /** 题目 → question.id */
    private Long questionId;

    /** 选项标识：A/B/C/D… */
    private String optionKey;

    private String optionText;

    /** 是否正确：0 否 / 1 是（至少 2 项且 ≥1 正确，应用层校验） */
    private Integer isCorrect;

    private Integer sortOrder;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    @TableLogic
    private Long deleteFlag;
}
