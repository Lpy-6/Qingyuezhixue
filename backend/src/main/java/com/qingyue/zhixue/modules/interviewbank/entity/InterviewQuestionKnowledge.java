package com.qingyue.zhixue.modules.interviewbank.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 面试题-知识点关联（scripts/sql/schema.sql · interview_question_knowledge；无 delete_flag，D3-5）。
 * 与刷题库共用同一棵知识点树（结论 22）；1–3 个应用层校验，编辑覆盖式（物理删旧插新）。
 */
@Data
@TableName("interview_question_knowledge")
public class InterviewQuestionKnowledge {

    @TableId(type = IdType.AUTO)
    private Long id;

    /** 面试题 → interview_question.id */
    private Long interviewQuestionId;

    /** 知识点 → knowledge_node.id */
    private Long knowledgeNodeId;

    private LocalDateTime createdAt;
}
