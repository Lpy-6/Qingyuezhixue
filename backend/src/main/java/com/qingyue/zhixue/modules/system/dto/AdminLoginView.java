package com.qingyue.zhixue.modules.system.dto;

/**
 * 登录校验所需的后台账号视图（跨模块契约，仅暴露认证必需字段，
 * 避免 auth 模块直接依赖 system 实体）。
 */
public record AdminLoginView(Long id, String username, String passwordHash, Integer status, Long roleId) {
}