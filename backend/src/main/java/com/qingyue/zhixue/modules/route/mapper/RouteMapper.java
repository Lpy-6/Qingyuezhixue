package com.qingyue.zhixue.modules.route.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.qingyue.zhixue.modules.route.entity.LearningRoute;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

import java.util.List;
import java.util.Map;

/** 学习路线 Mapper（逻辑删除由 MyBatis-Plus 全局配置自动过滤） */
@Mapper
public interface RouteMapper extends BaseMapper<LearningRoute> {

    /** 逻辑删除（D3-4）：delete_flag 置为行 id */
    @Update("UPDATE learning_route SET delete_flag = id, updated_at = UTC_TIMESTAMP() "
            + "WHERE id = #{id} AND delete_flag = 0")
    int softDeleteById(@Param("id") Long id);

    /** 学科名映射（只读跨表取名词，避免跨模块访问 subject 模块实体/Mapper） */
    @Select("SELECT id AS id, name AS name FROM subject WHERE delete_flag = 0")
    List<Map<String, Object>> listSubjectNames();
}
