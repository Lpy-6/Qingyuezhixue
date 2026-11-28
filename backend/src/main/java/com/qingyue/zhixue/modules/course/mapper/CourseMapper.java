package com.qingyue.zhixue.modules.course.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.qingyue.zhixue.modules.course.entity.Course;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

import java.util.List;
import java.util.Map;

/** 课程 Mapper（逻辑删除由 MyBatis-Plus 全局配置自动过滤） */
@Mapper
public interface CourseMapper extends BaseMapper<Course> {

    /** 逻辑删除（D3-4）：delete_flag 置为行 id，释放 (bvid, delete_flag) 唯一索引 */
    @Update("UPDATE course SET delete_flag = id, updated_at = UTC_TIMESTAMP() "
            + "WHERE id = #{id} AND delete_flag = 0")
    int softDeleteById(@Param("id") Long id);

    /** 按课程统计被路线引用数（A-C02 被引用列 + A-C05 删除阻断） */
    @Select("SELECT course_id AS courseId, COUNT(*) AS cnt FROM route_course "
            + "WHERE delete_flag = 0 GROUP BY course_id")
    List<Map<String, Object>> countRouteReferences();

    /** 统计被路线引用的课程数（A-C01 关联学科数之外的引用面统计备用） */
    @Select("SELECT COUNT(DISTINCT course_id) FROM route_course WHERE delete_flag = 0")
    long countReferencedCourses();

    /** 学科名映射（只读跨表取名词，避免跨模块访问 subject 模块实体/Mapper） */
    @Select("SELECT id AS id, name AS name FROM subject WHERE delete_flag = 0")
    List<Map<String, Object>> listSubjectNames();

    /** 课程被路线引用明细（courseId → 路线名列表，列表页「被引用」列装配） */
    @Select("SELECT rc.course_id AS courseId, r.name AS routeName FROM route_course rc "
            + "JOIN learning_route r ON r.id = rc.route_id AND r.delete_flag = 0 "
            + "WHERE rc.delete_flag = 0")
    List<Map<String, Object>> listRouteReferences();
}
