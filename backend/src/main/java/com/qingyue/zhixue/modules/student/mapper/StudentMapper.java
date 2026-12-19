package com.qingyue.zhixue.modules.student.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.qingyue.zhixue.modules.student.entity.Student;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

/**
 * 学员 Mapper（逻辑删除由 MyBatis-Plus 全局配置自动过滤）。
 * 学习/面试侧的聚合查询（03 §4.5/§4.6）在此以只读 SQL 实现：
 * 学员模块单向依赖作答、面试数据做统计，不反向调用其他模块 Mapper 或实体。
 * 日界统一按 Asia/Shanghai：DATETIME 存 UTC，聚合时 +8 小时取自然日。
 */
@Mapper
public interface StudentMapper extends BaseMapper<Student> {

    /** 逻辑删除（D3-4 唯一键释放策略）：delete_flag 置为行 id，手机号/邮箱立即释放 */
    @Update("UPDATE student SET delete_flag = id, updated_at = UTC_TIMESTAMP() "
            + "WHERE id = #{id} AND delete_flag = 0")
    int softDeleteById(@Param("id") Long id);

    /** 解除第三方身份关联（结论 117）：逻辑删除该学员的全部绑定行，openid 可被重新绑定 */
    @Update("UPDATE student_oauth_binding SET delete_flag = id, updated_at = UTC_TIMESTAMP() "
            + "WHERE student_id = #{studentId} AND delete_flag = 0")
    int deleteBindingsByStudentId(@Param("studentId") Long studentId);

    /** 作答聚合：刷题总数 / 正确数 / 有作答的自然日数（学习天数、累计练习天数） */
    @Select("<script>"
            + "SELECT student_id AS studentId, COUNT(*) AS practiceCount, "
            + "SUM(CASE WHEN is_correct = 1 THEN 1 ELSE 0 END) AS correctCount, "
            + "COUNT(DISTINCT DATE(practiced_at + INTERVAL 8 HOUR)) AS practiceDays "
            + "FROM practice_record WHERE delete_flag = 0 AND student_id IN "
            + "<foreach item='id' collection='studentIds' open='(' separator=',' close=')'>#{id}</foreach>"
            + " GROUP BY student_id"
            + "</script>")
    List<Map<String, Object>> practiceStats(@Param("studentIds") List<Long> studentIds);

    /** 面试累计：已生成报告的场次数（结论 96 口径，与发起流水分开） */
    @Select("<script>"
            + "SELECT r.student_id AS studentId, COUNT(*) AS interviewCount "
            + "FROM interview_record r "
            + "JOIN interview_report p ON p.interview_record_id = r.id AND p.delete_flag = 0 "
            + "WHERE r.delete_flag = 0 AND r.student_id IN "
            + "<foreach item='id' collection='studentIds' open='(' separator=',' close=')'>#{id}</foreach>"
            + " GROUP BY r.student_id"
            + "</script>")
    List<Map<String, Object>> interviewCounts(@Param("studentIds") List<Long> studentIds);

    /** 已学课程：按路线-课程引用计，仅统计仍有效的引用（结论 67/109） */
    @Select("<script>"
            + "SELECT c.student_id AS studentId, COUNT(*) AS learnedCount "
            + "FROM route_course_completion c "
            + "JOIN route_course rc ON rc.id = c.route_course_id AND rc.delete_flag = 0 "
            + "WHERE c.delete_flag = 0 AND c.student_id IN "
            + "<foreach item='id' collection='studentIds' open='(' separator=',' close=')'>#{id}</foreach>"
            + " GROUP BY c.student_id"
            + "</script>")
    List<Map<String, Object>> learnedCourseCounts(@Param("studentIds") List<Long> studentIds);

    /** 错题数：待复习状态的错题本行数 */
    @Select("<script>"
            + "SELECT student_id AS studentId, COUNT(*) AS wrongCount FROM wrong_question "
            + "WHERE delete_flag = 0 AND status = 1 AND student_id IN "
            + "<foreach item='id' collection='studentIds' open='(' separator=',' close=')'>#{id}</foreach>"
            + " GROUP BY student_id"
            + "</script>")
    List<Map<String, Object>> wrongQuestionCounts(@Param("studentIds") List<Long> studentIds);

    /** 有效作答的自然日（上海日界，倒序；连续学习天数与学习天数的判定基础） */
    @Select("SELECT DISTINCT DATE(practiced_at + INTERVAL 8 HOUR) AS day FROM practice_record "
            + "WHERE delete_flag = 0 AND student_id = #{studentId} ORDER BY day DESC LIMIT 400")
    List<LocalDate> distinctPracticeDays(@Param("studentId") Long studentId);

    /** 当日面试发起流水（配额的唯一事实来源，结论 96） */
    @Select("SELECT l.launched_at AS launchedAt, l.difficulty AS difficulty, "
            + "l.question_count AS questionCount, l.status AS status, "
            + "l.refunded_at AS refundedAt, s.name AS subjectName "
            + "FROM interview_launch_log l LEFT JOIN subject s ON s.id = l.subject_id "
            + "WHERE l.delete_flag = 0 AND l.student_id = #{studentId} AND l.launch_date = #{launchDate} "
            + "ORDER BY l.launched_at DESC")
    List<Map<String, Object>> todayLaunches(@Param("studentId") Long studentId,
                                            @Param("launchDate") LocalDate launchDate);

    /** 学员面试记录分页（方向取学科名；模板名为快照） */
    @Select("SELECT r.id AS id, r.started_at AS startedAt, s.name AS subjectName, "
            + "r.template_name AS templateName, r.difficulty AS difficulty, "
            + "r.question_count AS questionCount, r.overall_score AS overallScore, "
            + "r.score_mode AS scoreMode, (p.id IS NOT NULL) AS hasReport "
            + "FROM interview_record r "
            + "LEFT JOIN subject s ON s.id = r.subject_id "
            + "LEFT JOIN interview_report p ON p.interview_record_id = r.id AND p.delete_flag = 0 "
            + "WHERE r.delete_flag = 0 AND r.student_id = #{studentId} "
            + "ORDER BY r.started_at DESC")
    IPage<Map<String, Object>> pageInterviews(IPage<Map<String, Object>> page,
                                              @Param("studentId") Long studentId);

    /** 技术方向名称（资料区展示，仅取名称避免跨模块引用实体） */
    @Select("SELECT name FROM subject WHERE id = #{id} AND delete_flag = 0")
    String selectSubjectName(@Param("id") Long id);

    /** 学员端 P-M01：当前学员的第三方绑定列表（逻辑删除自动过滤） */
    @Select("SELECT id, provider, bound_at AS boundAt FROM student_oauth_binding "
            + "WHERE student_id = #{studentId} AND delete_flag = 0 ORDER BY bound_at DESC")
    List<Map<String, Object>> selectOauthBindings(@Param("studentId") Long studentId);

    /** 学员端 P-M05：解除本人第三方绑定（逻辑删除，delete_flag = id 释放 openid 唯一键） */
    @Update("UPDATE student_oauth_binding SET delete_flag = id, updated_at = UTC_TIMESTAMP() "
            + "WHERE id = #{bindingId} AND student_id = #{studentId} AND delete_flag = 0")
    int softDeleteOauthBinding(@Param("studentId") Long studentId, @Param("bindingId") Long bindingId);

    /** 校验学科存在且启用（个人中心「技术方向」与新手引导共用） */
    @Select("SELECT COUNT(*) FROM subject WHERE id = #{subjectId} AND status = 1 AND delete_flag = 0")
    long countEnabledSubject(@Param("subjectId") Long subjectId);

    /** 删除确认所需的明细规模：练习数 / 面试场数（A-U04 响应） */
    @Select("SELECT (SELECT COUNT(*) FROM practice_record WHERE delete_flag = 0 AND student_id = #{studentId}) "
            + "AS practiceCount, "
            + "(SELECT COUNT(*) FROM interview_record WHERE delete_flag = 0 AND student_id = #{studentId}) "
            + "AS interviewCount")
    Map<String, Object> deleteSummary(@Param("studentId") Long studentId);
}
