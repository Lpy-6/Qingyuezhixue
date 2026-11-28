package com.qingyue.zhixue.modules.system.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import com.qingyue.zhixue.modules.system.dto.AdminLoginView;
import com.qingyue.zhixue.modules.system.entity.AdminUser;
import com.qingyue.zhixue.modules.system.mapper.AdminUserMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.ZoneOffset;

/**
 * 后台账号查询服务：供 auth 模块单向依赖（模块间禁止直接访问对方 Mapper/实体）。
 * 仅承担认证所需的读取与登录时间回写，用户管理 CRUD 随 system 模块后续接入。
 */
@Service
@RequiredArgsConstructor
public class AdminAccountService {

    private final AdminUserMapper adminUserMapper;

    /**
     * 登录凭证查询：username 入参兼容「用户名或手机号」（2026-11-27 契约变更，D3-1 修订）。
     * 用户名唯一优先匹配，未命中再按手机号查询（两列各自唯一，均含 delete_flag 释放策略）。
     * 逻辑删除账号由全局逻辑删除过滤，按不存在处理（30009）。
     */
    public AdminLoginView findByAccount(String account) {
        AdminUser user = adminUserMapper.selectOne(
                new LambdaQueryWrapper<AdminUser>().eq(AdminUser::getUsername, account));
        if (user != null) {
            return toView(user);
        }
        user = adminUserMapper.selectOne(
                new LambdaQueryWrapper<AdminUser>().eq(AdminUser::getMobile, account));
        return toView(user);
    }

    public AdminLoginView findById(Long id) {
        return toView(adminUserMapper.selectById(id));
    }

    /** 登录成功回写最后登录时间（UTC 存储，database-rules 3.5） */
    public void markLogin(Long id) {
        LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC);
        adminUserMapper.update(null, new LambdaUpdateWrapper<AdminUser>()
                .eq(AdminUser::getId, id)
                .set(AdminUser::getLastLoginAt, now)
                .set(AdminUser::getUpdatedAt, now));
    }

    private AdminLoginView toView(AdminUser user) {
        if (user == null) {
            return null;
        }
        return new AdminLoginView(user.getId(), user.getUsername(), user.getPasswordHash(),
                user.getStatus(), user.getRoleId());
    }
}