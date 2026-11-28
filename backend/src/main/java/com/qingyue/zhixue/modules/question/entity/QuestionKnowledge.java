package com.qingyue.zhixue.modules.question.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 刷题题-知识点关联（scripts/sql/schema.sql · question_knowledge；无 delete_flag，D3-5）。
 * 1–3 个由应用层校验；编辑=物理删旧插新（覆盖式，03 §6）。
 */
@Data
@TableName("question_knowledge")
public class QuestionKnowledge {

    @TableId(type = IdType.AUTO)
    private Long id;

    /** 题目 → question.id */
    private Long questionId;

    /** 知识点 → knowledge_node.id */
    private Long knowledgeNodeId;

    private LocalDateTime createdAt;
}
