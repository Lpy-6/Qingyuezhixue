package com.qingyue.zhixue.modules.question.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.qingyue.zhixue.modules.question.entity.Question;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

import java.util.List;
import java.util.Map;

/** 刷题题目 Mapper（逻辑删除由 MyBatis-Plus 全局配置自动过滤） */
@Mapper
public interface QuestionMapper extends BaseMapper<Question> {

    /** 逻辑删除（D3-4）：delete_flag 置为行 id */
    @Update("UPDATE question SET delete_flag = id, updated_at = UTC_TIMESTAMP() "
            + "WHERE id = #{id} AND delete_flag = 0")
    int softDeleteById(@Param("id") Long id);

    /** 阶段与学科名映射（一次查询装配列表，避免行级 N+1） */
    @Select("SELECT s.id AS stageId, s.name AS stageName, s.subject_id AS subjectId, "
            + "sub.name AS subjectName FROM stage s "
            + "JOIN subject sub ON sub.id = s.subject_id AND sub.delete_flag = 0 "
            + "WHERE s.delete_flag = 0")
    List<Map<String, Object>> listStageNames();

    /** 按状态统计（A-Q01 统计卡） */
    @Select("SELECT status, COUNT(*) AS cnt FROM question WHERE delete_flag = 0 GROUP BY status")
    List<Map<String, Object>> countByStatus();

    /** 按题型统计（A-Q01 统计卡） */
    @Select("SELECT type, COUNT(*) AS cnt FROM question WHERE delete_flag = 0 GROUP BY type")
    List<Map<String, Object>> countByType();

    /** 题目答题次数（作答统计唯一事实来源为 practice_record，D3-9 默认排除已删学员） */
    @Select("SELECT COUNT(*) FROM practice_record pr "
            + "JOIN student s ON s.id = pr.student_id AND s.delete_flag = 0 "
            + "WHERE pr.question_id = #{questionId} AND pr.delete_flag = 0")
    long countAnswered(@Param("questionId") Long questionId);

    /** 题目判对次数（简答 score>=6 判对已由写入方落 is_correct） */
    @Select("SELECT COUNT(*) FROM practice_record pr "
            + "JOIN student s ON s.id = pr.student_id AND s.delete_flag = 0 "
            + "WHERE pr.question_id = #{questionId} AND pr.is_correct = 1 AND pr.delete_flag = 0")
    long countCorrect(@Param("questionId") Long questionId);

    /** 批量答题次数（批量删除阻断校验用，避免循环单查） */
    @Select("<script>SELECT pr.question_id AS questionId, COUNT(*) AS cnt FROM practice_record pr "
            + "JOIN student s ON s.id = pr.student_id AND s.delete_flag = 0 "
            + "WHERE pr.delete_flag = 0 AND pr.question_id IN "
            + "<foreach collection='questionIds' item='qid' open='(' separator=',' close=')'>#{qid}</foreach>"
            + " GROUP BY pr.question_id</script>")
    List<Map<String, Object>> countAnsweredBatch(@Param("questionIds") List<Long> questionIds);
}
