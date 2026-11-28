package com.qingyue.zhixue.modules.interviewbank.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.qingyue.zhixue.modules.interviewbank.entity.InterviewQuestion;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

import java.util.List;
import java.util.Map;

/** 面试题 Mapper（逻辑删除由 MyBatis-Plus 全局配置自动过滤） */
@Mapper
public interface InterviewQuestionMapper extends BaseMapper<InterviewQuestion> {

    /** 逻辑删除（D3-4）：delete_flag 置为行 id */
    @Update("UPDATE interview_question SET delete_flag = id, updated_at = UTC_TIMESTAMP() "
            + "WHERE id = #{id} AND delete_flag = 0")
    int softDeleteById(@Param("id") Long id);

    /** 学科名映射（只读跨表取名词，避免跨模块访问 subject 模块实体/Mapper） */
    @Select("SELECT id AS id, name AS name FROM subject WHERE delete_flag = 0")
    List<Map<String, Object>> listSubjectNames();

    /** 各主题被题目引用数（词表内计数；词表外主题在列表标注，不在此列） */
    @Select("SELECT topic AS topic, COUNT(*) AS cnt FROM interview_question "
            + "WHERE delete_flag = 0 AND topic IS NOT NULL GROUP BY topic")
    List<Map<String, Object>> countByTopic();

    /** 词表外主题列表（unclassified 标注用） */
    @Select("SELECT topic AS topic, COUNT(*) AS cnt FROM interview_question "
            + "WHERE delete_flag = 0 AND topic IS NOT NULL "
            + "AND topic NOT IN (SELECT name FROM interview_topic WHERE delete_flag = 0) "
            + "GROUP BY topic")
    List<Map<String, Object>> countOfflistTopics();
}
