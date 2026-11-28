package com.qingyue.zhixue.modules.interview.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.qingyue.zhixue.modules.interview.entity.CapabilityDimension;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

/** 能力维度字典 Mapper（逻辑删除由 MyBatis-Plus 全局配置自动过滤） */
@Mapper
public interface CapabilityDimensionMapper extends BaseMapper<CapabilityDimension> {

    /** 逻辑删除兜底（不开放删除入口；被模板使用时 30013 由应用层校验） */
    @Update("UPDATE capability_dimension SET delete_flag = id, updated_at = UTC_TIMESTAMP() "
            + "WHERE id = #{id} AND delete_flag = 0")
    int softDeleteById(@Param("id") Long id);

    /** 维度被模板引用数（A-DIM01 列表展示；30013 兜底校验查关联表） */
    @Select("SELECT dimension_id AS dimensionId, COUNT(*) AS cnt FROM interview_template_dimension "
            + "WHERE template_id IN (SELECT id FROM interview_template WHERE delete_flag = 0) "
            + "GROUP BY dimension_id")
    java.util.List<java.util.Map<String, Object>> countTemplateReferences();
}
