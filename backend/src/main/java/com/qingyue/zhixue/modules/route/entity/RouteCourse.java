package com.qingyue.zhixue.modules.route.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 路线-课程引用（scripts/sql/schema.sql · route_course）。
 * 引用顺序即学习顺序（结论 109）；「已学」勾选作用在本表引用条目上（结论 67）；
 * 唯一键 (route_id, course_id) 不含 delete_flag，删后复用原行（03 §6 复用机制，F4）。
 */
@Data
@TableName("route_course")
public class RouteCourse {

    @TableId(type = IdType.AUTO)
    private Long id;

    /** 路线 → learning_route.id */
    private Long routeId;

    /** 课程 → course.id（含跨学科补充课程） */
    private Long courseId;

    /** 课程顺序（↑↓ 排序改写为 1..N） */
    private Integer sortOrder;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    /** 逻辑删除：0 未删除 / 删除时置为行 id（移除引用；再添加同课程恢复原行复用） */
    @TableLogic
    private Long deleteFlag;
}
