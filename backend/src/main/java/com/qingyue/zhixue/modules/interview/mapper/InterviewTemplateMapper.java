package com.qingyue.zhixue.modules.interview.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.qingyue.zhixue.modules.interview.entity.InterviewTemplate;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

import java.util.List;
import java.util.Map;

/** 面试模板 Mapper（逻辑删除由 MyBatis-Plus 全局配置自动过滤） */
@Mapper
public interface InterviewTemplateMapper extends BaseMapper<InterviewTemplate> {

    /** 逻辑删除（D3-4）：delete_flag 置为行 id，释放 (name, delete_flag) 唯一索引 */
    @Update("UPDATE interview_template SET delete_flag = id, updated_at = UTC_TIMESTAMP() "
            + "WHERE id = #{id} AND delete_flag = 0")
    int softDeleteById(@Param("id") Long id);

    /** 模板被面试发起流水引用数（A-TP06 删除阻断，D4-12） */
    @Select("SELECT COUNT(*) FROM interview_launch_log WHERE template_id = #{templateId} AND delete_flag = 0")
    long countLaunchReferences(@Param("templateId") Long templateId);

    /** 学科名映射（只读跨表取名词，避免跨模块访问 subject 模块实体/Mapper） */
    @Select("SELECT id AS id, name AS name FROM subject WHERE delete_flag = 0")
    List<Map<String, Object>> listSubjectNames();
}
