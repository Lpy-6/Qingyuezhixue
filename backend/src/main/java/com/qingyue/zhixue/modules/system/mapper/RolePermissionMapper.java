package com.qingyue.zhixue.modules.system.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.qingyue.zhixue.modules.system.entity.RolePermission;
import org.apache.ibatis.annotations.Mapper;

/** 角色-权限关联 Mapper（全量覆盖式，无逻辑删除） */
@Mapper
public interface RolePermissionMapper extends BaseMapper<RolePermission> {
}