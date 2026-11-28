package com.qingyue.zhixue.modules.system.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.qingyue.zhixue.modules.system.entity.SystemSetting;
import org.apache.ibatis.annotations.Mapper;

/** 系统设置 Mapper（key-value 表，无逻辑删除） */
@Mapper
public interface SystemSettingMapper extends BaseMapper<SystemSetting> {
}