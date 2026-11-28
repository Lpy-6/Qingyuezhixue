package com.qingyue.zhixue.modules.course.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableLogic;
import com.baomidou.mybatisplus.annotation.TableName;
import com.baomidou.mybatisplus.annotation.Version;
import lombok.Data;

import java.time.LocalDateTime;

/** B 站课程库（scripts/sql/schema.sql · course；独立课程库，阶段/路线从库里勾选引用，结论 61） */
@Data
@TableName("course")
public class Course {

    @TableId(type = IdType.AUTO)
    private Long id;

    private String name;

    /** 封面 URL（外链，不经过上传接口） */
    private String coverUrl;

    /** 时长（分钟），展示层转 小时:分钟 */
    private Integer durationMinutes;

    /** 所属学科 → subject.id；NULL=「其他学科」兜底（结论 65，D3-8） */
    private Long subjectId;

    /** 来源：1 B站 / 2 其他 */
    private Integer source;

    /** 课程链接 */
    private String link;

    /** BV 号（由链接服务端解析落库；非 B 站来源为空，D4-10） */
    private String bvid;

    /** 播放量（人工维护展示字段，录入表单不收，结论 113 已知限制） */
    private Integer playCount;

    @Version
    private Integer version;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    /** 逻辑删除：0 未删除 / 删除时置为行 id（D3-4） */
    @TableLogic
    private Long deleteFlag;
}
