package com.qingyue.zhixue.modules.question.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.qingyue.zhixue.modules.question.entity.QuestionKnowledge;
import org.apache.ibatis.annotations.Delete;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

import java.util.List;
import java.util.Map;

/** 刷题题-知识点关联 Mapper（覆盖式维护：无 delete_flag，物理删旧插新） */
@Mapper
public interface QuestionKnowledgeMapper extends BaseMapper<QuestionKnowledge> {

    @Delete("DELETE FROM question_knowledge WHERE question_id = #{questionId}")
    int deleteByQuestionId(@Param("questionId") Long questionId);

    /** 批量覆盖（A-K05）：服务层先调用本方法清空再逐题插入 */
    @Delete("<script>DELETE FROM question_knowledge WHERE question_id IN "
            + "<foreach collection='questionIds' item='qid' open='(' separator=',' close=')'>#{qid}</foreach>"
            + "</script>")
    int deleteByQuestionIds(@Param("questionIds") List<Long> questionIds);

    /** 题目的知识点明细（详情装配；联节点表取名称与父级） */
    @Select("<script>SELECT qk.question_id AS questionId, qk.knowledge_node_id AS nodeId, "
            + "kn.name AS name, kn.parent_id AS parentId, pn.name AS parentName "
            + "FROM question_knowledge qk "
            + "JOIN knowledge_node kn ON kn.id = qk.knowledge_node_id AND kn.delete_flag = 0 "
            + "LEFT JOIN knowledge_node pn ON pn.id = kn.parent_id "
            + "WHERE qk.question_id IN "
            + "<foreach collection='questionIds' item='qid' open='(' separator=',' close=')'>#{qid}</foreach>"
            + "</script>")
    List<Map<String, Object>> listKnowledgeByQuestionIds(@Param("questionIds") List<Long> questionIds);

    /** 知识点被刷题题目引用总数（question 模块为 A-K05 校验提供计数支撑） */
    @Select("SELECT COUNT(*) FROM question_knowledge WHERE knowledge_node_id = #{nodeId}")
    long countByNodeId(@Param("nodeId") Long nodeId);

    /** 知识点节点信息（只读跨表校验：存在性/学科/启用状态，不跨模块访问 knowledge 实体） */
    @Select("<script>SELECT id AS id, subject_id AS subjectId, status AS status FROM knowledge_node "
            + "WHERE id IN "
            + "<foreach collection='nodeIds' item='nid' open='(' separator=',' close=')'>#{nid}</foreach>"
            + "</script>")
    List<Map<String, Object>> listNodeInfo(@Param("nodeIds") List<Long> nodeIds);

    /** 全量节点信息（导入解析用：名称→节点映射；受控树规模有限） */
    @Select("SELECT id AS id, subject_id AS subjectId, parent_id AS parentId, name AS name, "
            + "status AS status FROM knowledge_node WHERE delete_flag = 0")
    List<Map<String, Object>> listAllNodeInfo();
}
