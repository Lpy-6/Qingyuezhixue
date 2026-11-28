package com.qingyue.zhixue.modules.question.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.util.List;

/**
 * 题目新增/编辑请求（A-Q04/A-Q05）。
 * 选项 ≥2 且 ≥1 正确；知识点 1–3 个且属同学科受控树；简答须带得分点（≥2，结论 34）；
 * 新增初始状态=3 待审核（结论 108）；编辑后状态保持原状态。
 */
@Data
public class QuestionSaveRequest {

    @NotNull(message = "所属阶段不能为空")
    private Long stageId;

    @NotNull(message = "题型不能为空")
    @Min(value = 1, message = "题型取值非法")
    @Max(value = 4, message = "题型取值非法")
    private Integer type;

    @Min(value = 1, message = "难度取值非法")
    @Max(value = 3, message = "难度取值非法")
    private Integer difficulty;

    @NotBlank(message = "题干不能为空")
    private String content;

    /** 选项（单选/多选必填 ≥2 项；判断/简答为空） */
    @Size(max = 8, message = "选项数量超出范围")
    private List<OptionItem> options;

    /** 判断题「正确/错误」或简答题参考答案；单选/多选不传 */
    private String answer;

    /** 简答题得分点（≥2） */
    private List<String> scoringPoints;

    private String analysis;

    /** 自由文本标签（逗号分隔，仅展示） */
    @Size(max = 255, message = "标签不能超过 255 字")
    private String tags;

    /** 知识点 1–3 个（受控树，须属同学科） */
    @Size(min = 1, max = 3, message = "知识点须为 1–3 个")
    private List<Long> knowledgeNodeIds;

    private Integer version;

    /** 选项项（key 为 A/B/C/D…） */
    @Data
    public static class OptionItem {
        @NotBlank(message = "选项标识不能为空")
        private String key;

        @NotBlank(message = "选项内容不能为空")
        @Size(max = 500, message = "选项内容不能超过 500 字")
        private String text;

        @NotNull(message = "选项须标注是否正确")
        private Boolean isCorrect;
    }
}
