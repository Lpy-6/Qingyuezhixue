package com.qingyue.zhixue.modules.subject.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.qingyue.zhixue.modules.subject.entity.Stage;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

import java.util.List;
import java.util.Map;

/** 阶段 Mapper（逻辑删除由 MyBatis-Plus 全局配置自动过滤） */
@Mapper
public interface StageMapper extends BaseMapper<Stage> {

    /** 逻辑删除（D3-4）：delete_flag 置为行 id，释放 (subject_id, name, delete_flag) 唯一索引 */
    @Update("UPDATE stage SET delete_flag = id, updated_at = UTC_TIMESTAMP() "
            + "WHERE id = #{id} AND delete_flag = 0")
    int softDeleteById(@Param("id") Long id);

    /** 按阶段统计题目数（阶段卡片与删除阻断提示共用；全部状态题目） */
    @Select("SELECT stage_id AS stageId, COUNT(*) AS cnt FROM question "
            + "WHERE delete_flag = 0 GROUP BY stage_id")
    List<Map<String, Object>> countQuestionsByStage();

    /** 单阶段题目数（A-S11 删除阻断与视图装配） */
    @Select("SELECT COUNT(*) FROM question WHERE stage_id = #{stageId} AND delete_flag = 0")
    long countQuestionsByStageId(@Param("stageId") Long stageId);
}
