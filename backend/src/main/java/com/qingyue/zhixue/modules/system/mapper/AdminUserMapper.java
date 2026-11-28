package com.qingyue.zhixue.modules.system.mapper;

import com.baomidou.mybatisplus.core.mapper.BaseMapper;
import com.qingyue.zhixue.modules.system.entity.AdminUser;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

import java.util.List;
import java.util.Map;

/** 后台用户 Mapper（逻辑删除由 MyBatis-Plus 全局配置自动过滤） */
@Mapper
public interface AdminUserMapper extends BaseMapper<AdminUser> {

    /**
     * 逻辑删除（D3-4 唯一键释放策略）：delete_flag 置为行 id 而非 1，
     * 使 (username, delete_flag) / (mobile, delete_flag) 唯一索引立即释放。
     */
    @Update("UPDATE admin_user SET delete_flag = id, updated_at = UTC_TIMESTAMP() "
            + "WHERE id = #{id} AND delete_flag = 0")
    int softDeleteById(@Param("id") Long id);

    /** 按角色分组统计用户数（排除已删账号；避免逐角色 N+1 计数） */
    @Select("SELECT role_id AS roleId, COUNT(*) AS userCount FROM admin_user "
            + "WHERE delete_flag = 0 GROUP BY role_id")
    List<Map<String, Object>> countByRole();
}