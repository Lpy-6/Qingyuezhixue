package com.qingyue.zhixue.modules.interviewbank.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import com.baomidou.mybatisplus.annotation.Version;
import lombok.Data;

import java.time.LocalDateTime;

/** 面试主题词表（scripts/sql/schema.sql · interview_topic；全局词表不分学科，结论 111） */
@Data
@TableName("interview_topic")
public class InterviewTopic {

    @TableId(type = IdType.AUTO)
    private Long id;

    private String name;

    private Integer sortOrder;

    @Version
    private Integer version;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    /** 逻辑删除：下有题目引用时删除阻断 30007（A-I14） */
    @TableLogic
    private Long deleteFlag;
}
