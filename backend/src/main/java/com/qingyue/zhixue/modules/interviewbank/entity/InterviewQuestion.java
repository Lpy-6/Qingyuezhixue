package com.qingyue.zhixue.modules.interviewbank.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableField;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import com.baomidou.mybatisplus.annotation.Version;
import com.baomidou.mybatisplus.extension.handlers.JacksonTypeHandler;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

/**
 * 面试题库（scripts/sql/schema.sql · interview_question；与刷题题库物理分离，结论 16）。
 * 不参与审核流（启停用替代）；AI 补生成题只存本场快照、不回写本表（结论 72）。
 */
@Data
@TableName(value = "interview_question", autoResultMap = true)
public class InterviewQuestion {

    @TableId(type = IdType.AUTO)
    private Long id;

    /** 面试方向 → subject.id */
    private Long subjectId;

    private String content;

    /** 参考答案（可留空） */
    private String referenceAnswer;

    /** 得分点数组（判分依赖） */
    @TableField(typeHandler = JacksonTypeHandler.class)
    private List<String> scoringPoints;

    /** 主题（词表外主题可录，列表标注；NULL=未分类） */
    private String topic;

    /** 难度：1 简单 / 2 中等（默认）/ 3 困难 */
    private Integer difficulty;

    /** 标签（自由文本） */
    private String tags;

    /** 来源：1 手工录入 / 2 Markdown 导入 / 3 Excel 导入 / 4 知识库解析（K5 预留） */
    private Integer sourceType;

    /** 导入来源文件名（文件不入库，仅留名，结论 118） */
    private String sourceDocName;

    /** 状态：1 启用 / 2 停用（停用不参与抽题，不影响历史） */
    private Integer status;

    @Version
    private Integer version;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    /** 逻辑删除：被历史面试记录引用不影响（逐题评分存快照，结论 68） */
    @TableLogic
    private Long deleteFlag;
}
