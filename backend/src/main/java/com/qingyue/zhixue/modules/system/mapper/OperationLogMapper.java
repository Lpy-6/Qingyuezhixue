package com.qingyue.zhixue.modules.system.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.qingyue.zhixue.modules.system.entity.OperationLog;
import org.apache.ibatis.annotations.Mapper;

/** 操作日志 Mapper（审计表，无逻辑删除） */
@Mapper
public interface OperationLogMapper extends BaseMapper<OperationLog> {
}