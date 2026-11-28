package com.qingyue.zhixue.modules.question.entity;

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

/** 刷题题目（scripts/sql/schema.sql · question；挂阶段不挂课程，五状态审核流，结论 108） */
@Data
@TableName(value = "question", autoResultMap = true)
public class Question {

    @TableId(type = IdType.AUTO)
    private Long id;

    /** 所属阶段 → stage.id（唯一挂载点，结论 3） */
    private Long stageId;

    /** 题型：1 单选 / 2 多选 / 3 判断 / 4 简答 */
    private Integer type;

    /** 难度：1 简单 / 2 中等（默认）/ 3 困难 */
    private Integer difficulty;

    private String content;

    /** 判断题「正确/错误」；简答题参考答案；单选/多选 NULL（正确项在选项表） */
    private String answer;

    /** 简答题得分点数组（≥2 录入约定，结论 34）；非简答 NULL */
    @TableField(typeHandler = JacksonTypeHandler.class)
    private List<String> scoringPoints;

    private String analysis;

    /** 标签（自由文本，逗号分隔，仅展示） */
    private String tags;

    /** 状态：1 已上架 / 2 已下架 / 3 待审核（默认）/ 4 草稿（预留不启用）/ 5 已驳回 */
    private Integer status;

    /** 驳回原因（通过或重新提交时清空） */
    private String rejectReason;

    @Version
    private Integer version;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    /** 逻辑删除：被作答过的题删除阻断（30007，改用下架），未被作答可删 */
    @TableLogic
    private Long deleteFlag;
}
