package com.qingyue.zhixue.modules.interviewbank.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.qingyue.zhixue.modules.interviewbank.entity.InterviewQuestionKnowledge;
import org.apache.ibatis.annotations.Delete;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

import java.util.List;
import java.util.Map;

/** 面试题-知识点关联 Mapper（覆盖式维护：无 delete_flag，物理删旧插新） */
@Mapper
public interface InterviewQuestionKnowledgeMapper extends BaseMapper<InterviewQuestionKnowledge> {

    @Delete("DELETE FROM interview_question_knowledge WHERE interview_question_id = #{questionId}")
    int deleteByQuestionId(@Param("questionId") Long questionId);

    /** 面试题的知识点明细（列表/详情装配；联节点表取名称与父级） */
    @Select("<script>SELECT ik.interview_question_id AS questionId, ik.knowledge_node_id AS nodeId, "
            + "kn.name AS name, kn.parent_id AS parentId, pn.name AS parentName "
            + "FROM interview_question_knowledge ik "
            + "JOIN knowledge_node kn ON kn.id = ik.knowledge_node_id AND kn.delete_flag = 0 "
            + "LEFT JOIN knowledge_node pn ON pn.id = kn.parent_id "
            + "WHERE ik.interview_question_id IN "
            + "<foreach collection='questionIds' item='qid' open='(' separator=',' close=')'>#{qid}</foreach>"
            + "</script>")
    List<Map<String, Object>> listKnowledgeByQuestionIds(@Param("questionIds") List<Long> questionIds);

    /** 按知识点筛选面试题（A-I01 knowledgeNodeId 过滤） */
    @Select("SELECT interview_question_id FROM interview_question_knowledge "
            + "WHERE knowledge_node_id = #{nodeId}")
    List<Long> listQuestionIdsByNodeId(@Param("nodeId") Long nodeId);

    /** 知识点节点信息（只读跨表校验：存在性/学科/启用状态） */
    @Select("<script>SELECT id AS id, subject_id AS subjectId, status AS status FROM knowledge_node "
            + "WHERE id IN "
            + "<foreach collection='nodeIds' item='nid' open='(' separator=',' close=')'>#{nid}</foreach>"
            + "</script>")
    List<Map<String, Object>> listNodeInfo(@Param("nodeIds") List<Long> nodeIds);

    /** 全量节点信息（导入解析用：名称→节点映射；受控树规模有限） */
    @Select("SELECT id AS id, subject_id AS subjectId, name AS name, status AS status "
            + "FROM knowledge_node WHERE delete_flag = 0")
    List<Map<String, Object>> listAllNodeInfo();
}
