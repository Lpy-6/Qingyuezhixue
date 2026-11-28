package com.qingyue.zhixue.modules.route.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.Data;

import java.time.LocalDateTime;
import java.util.List;

/** 学习路线模块 DTO 集合（A-R01~A-R09） */
public final class RouteModels {

    private RouteModels() {
    }

    /** 路线新增/编辑请求（A-R02/A-R03；DB 无唯一约束允许重名） */
    @Data
    public static class SaveRequest {
        @NotBlank(message = "路线名称不能为空")
        @Size(max = 100, message = "路线名称不能超过 100 字")
        private String name;

        @NotNull(message = "关联学科不能为空")
        private Long subjectId;

        private Integer status;

        @Size(max = 50, message = "图标不能超过 50 字")
        private String icon;

        @Size(max = 100, message = "适合学历不能超过 100 字")
        private String targetEducation;

        @Size(max = 100, message = "适合人群不能超过 100 字")
        private String audience;

        @Size(max = 5000, message = "路线描述不能超过 5000 字")
        private String description;

        private Integer version;
    }

    /** 从课程库添加引用请求（A-R07）：多选课程，追加至末尾 */
    @Data
    public static class AddCoursesRequest {
        @NotNull(message = "courseIds 不能为空")
        private List<Long> courseIds;
    }

    /** ↑↓ 排序请求（A-R09）：引用顺序即学习顺序（结论 109） */
    @Data
    public static class SortCoursesRequest {
        @NotNull(message = "orderedRouteCourseIds 不能为空")
        private List<Long> orderedRouteCourseIds;
    }

    /** 引用课程条目（卡片预览/详情表格共用） */
    public record CourseItem(
            Long routeCourseId,
            Long courseId,
            String name,
            String coverUrl,
            String link,
            String bvid,
            Integer durationMinutes,
            Integer source,
            Integer sortOrder
    ) {
    }

    /** 路线卡片（A-R01）：课程数 / 总计时长 / 前 4 门课程预览 */
    public record CardView(
            Long id,
            String name,
            Integer status,
            Long subjectId,
            String subjectName,
            String icon,
            String targetEducation,
            String audience,
            String description,
            long courseCount,
            long totalDurationMinutes,
            List<CourseItem> coursePreview,
            Integer version,
            LocalDateTime createdAt
    ) {
    }

    /** 路线详情（A-R06）：详情卡 + 全量课程表格，兼供学员视角预览弹窗复用 */
    public record DetailView(
            Long id,
            String name,
            Integer status,
            Long subjectId,
            String subjectName,
            String icon,
            String targetEducation,
            String audience,
            String description,
            Integer version,
            List<CourseItem> courses
    ) {
    }
}
