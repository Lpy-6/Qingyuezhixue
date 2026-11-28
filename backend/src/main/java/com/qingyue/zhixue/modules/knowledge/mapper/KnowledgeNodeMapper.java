package com.qingyue.zhixue.modules.knowledge.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.qingyue.zhixue.modules.knowledge.entity.KnowledgeNode;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

import java.util.List;
import java.util.Map;

/** 知识点节点 Mapper（逻辑删除由 MyBatis-Plus 全局配置自动过滤） */
@Mapper
public interface KnowledgeNodeMapper extends BaseMapper<KnowledgeNode> {

    /** 逻辑删除兜底（不开放删除入口；被题目/面试题引用时 30012 由应用层校验） */
    @Update("UPDATE knowledge_node SET delete_flag = id, updated_at = UTC_TIMESTAMP() "
            + "WHERE id = #{id} AND delete_flag = 0")
    int softDeleteById(Long id);

    /** 按知识点统计刷题题目引用数（仅存活题目） */
    @Select("SELECT qk.knowledge_node_id AS nodeId, COUNT(*) AS cnt FROM question_knowledge qk "
            + "JOIN question q ON q.id = qk.question_id AND q.delete_flag = 0 "
            + "GROUP BY qk.knowledge_node_id")
    List<Map<String, Object>> countQuestionReferences();

    /** 按知识点统计面试题引用数（仅存活题目；共用同一棵树，结论 22） */
    @Select("SELECT ik.knowledge_node_id AS nodeId, COUNT(*) AS cnt FROM interview_question_knowledge ik "
            + "JOIN interview_question q ON q.id = ik.interview_question_id AND q.delete_flag = 0 "
            + "GROUP BY ik.knowledge_node_id")
    List<Map<String, Object>> countInterviewQuestionReferences();

    /** 学科名映射（只读跨表取名词，避免跨模块访问 subject 模块实体/Mapper） */
    @Select("SELECT id AS id, name AS name FROM subject WHERE delete_flag = 0")
    List<Map<String, Object>> listSubjectNames();
}
