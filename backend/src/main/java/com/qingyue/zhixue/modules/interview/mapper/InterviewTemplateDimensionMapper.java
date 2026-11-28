package com.qingyue.zhixue.modules.interview.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.qingyue.zhixue.modules.interview.entity.InterviewTemplateDimension;
import org.apache.ibatis.annotations.Delete;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

import java.util.List;
import java.util.Map;

/** 模板维度权重 Mapper（覆盖式维护：无 delete_flag，物理删旧插新） */
@Mapper
public interface InterviewTemplateDimensionMapper extends BaseMapper<InterviewTemplateDimension> {

    @Delete("DELETE FROM interview_template_dimension WHERE template_id = #{templateId}")
    int deleteByTemplateId(@Param("templateId") Long templateId);

    /** 模板的维度权重明细（联维度字典取名称） */
    @Select("SELECT td.template_id AS templateId, td.dimension_id AS dimensionId, "
            + "td.weight AS weight, d.name AS dimensionName "
            + "FROM interview_template_dimension td "
            + "JOIN capability_dimension d ON d.id = td.dimension_id "
            + "ORDER BY td.template_id, d.sort_order, td.id")
    List<Map<String, Object>> listDetails();

    /** 维度被模板引用数（30013 兜底校验） */
    @Select("SELECT COUNT(*) FROM interview_template_dimension td "
            + "JOIN interview_template t ON t.id = td.template_id AND t.delete_flag = 0 "
            + "WHERE td.dimension_id = #{dimensionId}")
    long countByDimensionId(@Param("dimensionId") Long dimensionId);
}
