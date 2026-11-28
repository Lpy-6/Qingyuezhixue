package com.qingyue.zhixue.modules.system.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.qingyue.zhixue.modules.system.entity.Permission;
import org.apache.ibatis.annotations.Mapper;

/** 权限树 Mapper */
@Mapper
public interface PermissionMapper extends BaseMapper<Permission> {
}