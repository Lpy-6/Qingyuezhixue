package com.qingyue.zhixue.modules.question.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.qingyue.zhixue.modules.question.entity.QuestionOption;
import org.apache.ibatis.annotations.Delete;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;

/** 题目选项 Mapper */
@Mapper
public interface QuestionOptionMapper extends BaseMapper<QuestionOption> {

    /** 覆盖式重建选项：唯一键 (question_id, option_key) 不含 delete_flag，旧行物理删除后再插入 */
    @Delete("DELETE FROM question_option WHERE question_id = #{questionId}")
    int deleteByQuestionId(@Param("questionId") Long questionId);
}
