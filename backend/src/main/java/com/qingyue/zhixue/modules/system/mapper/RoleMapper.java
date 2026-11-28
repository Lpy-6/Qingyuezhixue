package com.qingyue.zhixue.modules.system.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.qingyue.zhixue.modules.system.entity.Role;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Update;

/** 角色 Mapper（逻辑删除由 MyBatis-Plus 全局配置自动过滤） */
@Mapper
public interface RoleMapper extends BaseMapper<Role> {

    /** 逻辑删除（D3-4）：delete_flag 置为行 id，释放 (code, delete_flag) 唯一索引 */
    @Update("UPDATE role SET delete_flag = id, updated_at = UTC_TIMESTAMP() "
            + "WHERE id = #{id} AND delete_flag = 0")
    int softDeleteById(@Param("id") Long id);
}