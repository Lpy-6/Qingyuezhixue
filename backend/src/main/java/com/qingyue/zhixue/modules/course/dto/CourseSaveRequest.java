package com.qingyue.zhixue.modules.course.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.util.List;

/**
 * 课程新增/编辑请求（A-C03/A-C04；2026-11-29 多学科修订）。
 * subjectIds 多选：首个=主学科（落 course.subject_id），全部落 course_subject 关联表；
 * 空/缺省=「其他学科」兜底（subject_id NULL）。play_count 表单不收（人工维护，D4-10）；
 * BV 号由服务端从 link 解析落库。
 */
@Data
public class CourseSaveRequest {

    @NotBlank(message = "课程名称不能为空")
    @Size(max = 100, message = "课程名称不能超过 100 字")
    private String name;

    @Size(max = 500, message = "封面 URL 不能超过 500 字")
    private String coverUrl;

    @NotNull(message = "时长不能为空")
    @Min(value = 0, message = "时长不能为负数")
    @Max(value = 1000000, message = "时长超出合理范围")
    private Integer durationMinutes;

    /** 关联学科多选；空=其他学科兜底；首个为主学科 */
    @Size(max = 20, message = "关联学科最多 20 个")
    private List<Long> subjectIds;

    @NotNull(message = "来源不能为空")
    @Min(value = 1, message = "来源取值非法")
    @Max(value = 2, message = "来源取值非法")
    private Integer source;

    /** 课程链接；非空时校验 URL 格式，B 站链接由服务端解析 BV 号 */
    @Size(max = 500, message = "课程链接不能超过 500 字")
    private String link;

    private Integer version;
}
