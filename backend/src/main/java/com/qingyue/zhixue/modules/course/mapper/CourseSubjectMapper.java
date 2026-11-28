package com.qingyue.zhixue.modules.course.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.qingyue.zhixue.modules.course.entity.CourseSubject;
import org.apache.ibatis.annotations.Delete;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

import java.util.List;
import java.util.Map;

/** 课程-学科关联 Mapper（覆盖式维护：物理删旧插新） */
@Mapper
public interface CourseSubjectMapper extends BaseMapper<CourseSubject> {

    @Delete("DELETE FROM course_subject WHERE course_id = #{courseId}")
    int deleteByCourseId(@Param("courseId") Long courseId);

    /** 学科名明细（课程视图装配；按 sort_order 保持提交顺序） */
    @Select("<script>SELECT cs.course_id AS courseId, cs.subject_id AS subjectId, "
            + "s.name AS subjectName FROM course_subject cs "
            + "JOIN subject s ON s.id = cs.subject_id AND s.delete_flag = 0 "
            + "WHERE cs.course_id IN "
            + "<foreach collection='courseIds' item='cid' open='(' separator=',' close=')'>#{cid}</foreach>"
            + " ORDER BY cs.course_id, cs.sort_order</script>")
    List<Map<String, Object>> listSubjectDetails(@Param("courseIds") List<Long> courseIds);

    /** 学科命中课程（课程库筛选：任一关联学科命中即计入） */
    @Select("SELECT course_id FROM course_subject WHERE subject_id = #{subjectId}")
    List<Long> listCourseIdsBySubject(@Param("subjectId") Long subjectId);
}
