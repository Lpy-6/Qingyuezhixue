package com.qingyue.zhixue.modules.course.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 课程-学科关联（course_subject；2026-11-29 契约修订：课程学科由单选改为多选，D3-8 修订）。
 * 无 delete_flag（覆盖式维护：编辑=物理删旧插新，同 question_knowledge 类，03 §6）；
 * 首个关联=主学科，与 course.subject_id 冗余一致；subject_id NULL=「其他学科」兜底不入本表。
 */
@Data
@TableName("course_subject")
public class CourseSubject {

    @TableId(type = IdType.AUTO)
    private Long id;

    /** 课程 → course.id */
    private Long courseId;

    /** 学科 → subject.id */
    private Long subjectId;

    /** 学科顺序（提交顺序；sort_order=1 即主学科） */
    private Integer sortOrder;

    private LocalDateTime createdAt;
}
