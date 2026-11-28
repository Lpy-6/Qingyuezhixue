package com.qingyue.zhixue.modules.interviewbank.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.qingyue.zhixue.modules.interviewbank.entity.InterviewTopic;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

/** 面试主题词表 Mapper（逻辑删除由 MyBatis-Plus 全局配置自动过滤） */
@Mapper
public interface InterviewTopicMapper extends BaseMapper<InterviewTopic> {

    /** 逻辑删除（D3-4）：delete_flag 置为行 id，释放 (name, delete_flag) 唯一索引 */
    @Update("UPDATE interview_topic SET delete_flag = id, updated_at = UTC_TIMESTAMP() "
            + "WHERE id = #{id} AND delete_flag = 0")
    int softDeleteById(@Param("id") Long id);

    /** 词表项被题目引用数（A-I12 计数 + A-I14 删除阻断） */
    @Select("SELECT COUNT(*) FROM interview_question WHERE topic = #{name} AND delete_flag = 0")
    long countQuestionsByTopicName(@Param("name") String name);
}
