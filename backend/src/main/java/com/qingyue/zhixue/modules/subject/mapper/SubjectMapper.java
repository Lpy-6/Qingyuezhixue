package com.qingyue.zhixue.modules.subject.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.qingyue.zhixue.modules.subject.entity.Subject;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

import java.util.Map;

/** 学科 Mapper（逻辑删除由 MyBatis-Plus 全局配置自动过滤） */
@Mapper
public interface SubjectMapper extends BaseMapper<Subject> {

    /** 逻辑删除（D3-4 唯一键释放策略）：delete_flag 置为行 id，释放 (name, delete_flag) 唯一索引 */
    @Update("UPDATE subject SET delete_flag = id, updated_at = UTC_TIMESTAMP() "
            + "WHERE id = #{id} AND delete_flag = 0")
    int softDeleteById(@Param("id") Long id);

    /** 按学科统计阶段数（学科卡片展示） */
    @Select("SELECT subject_id AS subjectId, COUNT(*) AS cnt FROM stage "
            + "WHERE delete_flag = 0 GROUP BY subject_id")
    java.util.List<Map<String, Object>> countStagesBySubject();

    /** 按学科统计课程数（多学科口径：course_subject 关联命中或主学科命中均计入；NULL=其他学科不计入） */
    @Select("SELECT cs.subject_id AS subjectId, COUNT(DISTINCT c.id) AS cnt "
            + "FROM course c JOIN course_subject cs ON cs.course_id = c.id "
            + "WHERE c.delete_flag = 0 GROUP BY cs.subject_id")
    java.util.List<Map<String, Object>> countCoursesBySubject();

    /** 按学科统计学习路线数（经 stage 无关，路线直接挂学科） */
    @Select("SELECT subject_id AS subjectId, COUNT(*) AS cnt FROM learning_route "
            + "WHERE delete_flag = 0 GROUP BY subject_id")
    java.util.List<Map<String, Object>> countRoutesBySubject();

    /** 按学科统计题目数（题目经阶段挂学科） */
    @Select("SELECT s.subject_id AS subjectId, COUNT(*) AS cnt FROM question q "
            + "JOIN stage s ON s.id = q.stage_id AND s.delete_flag = 0 "
            + "WHERE q.delete_flag = 0 GROUP BY s.subject_id")
    java.util.List<Map<String, Object>> countQuestionsBySubject();

    /** 题目总数（A-S01 统计卡，全部状态） */
    @Select("SELECT COUNT(*) FROM question WHERE delete_flag = 0")
    long countAllQuestions();

    /**
     * 学科删除阻断引用计数（A-S06 / 结论 75：任一引用即阻断 30007，响应供三态提示）。
     * 跨表只读统计放本模块自身 SQL，不跨模块访问其他领域 Mapper/实体。
     */
    @Select("SELECT "
            + "(SELECT COUNT(*) FROM stage WHERE subject_id = #{id} AND delete_flag = 0) AS stageCount, "
            + "(SELECT COUNT(*) FROM question q JOIN stage s ON s.id = q.stage_id AND s.delete_flag = 0 "
            + "  WHERE s.subject_id = #{id} AND q.delete_flag = 0) AS questionCount, "
            + "(SELECT COUNT(*) FROM course c WHERE c.delete_flag = 0 AND "
            + "  (c.subject_id = #{id} OR EXISTS(SELECT 1 FROM course_subject cs "
            + "    WHERE cs.course_id = c.id AND cs.subject_id = #{id}))) AS courseCount, "
            + "(SELECT COUNT(*) FROM learning_route WHERE subject_id = #{id} AND delete_flag = 0) AS routeCount, "
            + "(SELECT COUNT(*) FROM knowledge_node WHERE subject_id = #{id} AND delete_flag = 0) AS knowledgeNodeCount, "
            + "(SELECT COUNT(*) FROM interview_question WHERE subject_id = #{id} AND delete_flag = 0) AS interviewQuestionCount, "
            + "(SELECT COUNT(*) FROM interview_template WHERE subject_id = #{id} AND delete_flag = 0) AS templateCount, "
            + "(SELECT COUNT(*) FROM interview_launch_log WHERE subject_id = #{id} AND delete_flag = 0) AS launchCount")
    Map<String, Object> countSubjectReferences(@Param("id") Long id);
}
