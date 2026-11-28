package com.qingyue.zhixue.modules.route.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.qingyue.zhixue.modules.route.entity.RouteCourse;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

import java.util.List;
import java.util.Map;

/** 路线-课程引用 Mapper（逻辑删除由 MyBatis-Plus 全局配置自动过滤） */
@Mapper
public interface RouteCourseMapper extends BaseMapper<RouteCourse> {

    /** 逻辑删除（移除引用；再添加同课程恢复原行复用，避免 uk_route_course 唯一键冲突） */
    @Update("UPDATE route_course SET delete_flag = id, updated_at = UTC_TIMESTAMP() "
            + "WHERE id = #{id} AND delete_flag = 0")
    int softDeleteById(@Param("id") Long id);

    /** 路线的引用课程明细（联课程表取展示字段；按 sort_order 即学习顺序） */
    @Select("SELECT rc.id AS routeCourseId, rc.route_id AS routeId, rc.course_id AS courseId, "
            + "c.name AS name, c.cover_url AS coverUrl, c.link AS link, c.bvid AS bvid, "
            + "c.duration_minutes AS durationMinutes, c.source AS source, rc.sort_order AS sortOrder "
            + "FROM route_course rc JOIN course c ON c.id = rc.course_id AND c.delete_flag = 0 "
            + "WHERE rc.delete_flag = 0 ORDER BY rc.route_id, rc.sort_order, rc.id")
    List<Map<String, Object>> listRouteCourseDetails();

    /** 按路线聚合课程数与总时长（卡片列表一次查询装配，避免行级 N+1） */
    @Select("SELECT rc.route_id AS routeId, COUNT(*) AS courseCount, "
            + "COALESCE(SUM(c.duration_minutes), 0) AS totalDurationMinutes "
            + "FROM route_course rc JOIN course c ON c.id = rc.course_id AND c.delete_flag = 0 "
            + "WHERE rc.delete_flag = 0 GROUP BY rc.route_id")
    List<Map<String, Object>> aggregateByRoute();

    /** 课程存在性校验（只读跨表计数，不访问 course 模块实体） */
    @Select("SELECT COUNT(*) FROM course WHERE id = #{courseId} AND delete_flag = 0")
    long countActiveCourse(@Param("courseId") Long courseId);

    /** 查引用行（含已删行，供「删后复用」判定；唯一键 (route_id, course_id) 保证至多一行） */
    @Select("SELECT id AS id, delete_flag AS deleteFlag FROM route_course "
            + "WHERE route_id = #{routeId} AND course_id = #{courseId}")
    Map<String, Object> findRowIgnoreDeleted(@Param("routeId") Long routeId, @Param("courseId") Long courseId);

    /** 恢复原行（删后复用：delete_flag 置 0 并更新顺序，03 §6） */
    @Update("UPDATE route_course SET delete_flag = 0, sort_order = #{sortOrder}, "
            + "updated_at = UTC_TIMESTAMP() WHERE id = #{id}")
    int restoreRow(@Param("id") Long id, @Param("sortOrder") int sortOrder);

    /** 删除路线时级联逻辑删除其全部引用（A-R05） */
    @Update("UPDATE route_course SET delete_flag = id, updated_at = UTC_TIMESTAMP() "
            + "WHERE route_id = #{routeId} AND delete_flag = 0")
    int softDeleteByRoute(@Param("routeId") Long routeId);
}
