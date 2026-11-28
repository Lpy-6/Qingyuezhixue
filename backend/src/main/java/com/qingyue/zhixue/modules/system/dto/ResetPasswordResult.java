package com.qingyue.zhixue.modules.system.dto;

/** A-M07 重置密码响应：默认密码仅此一次明文展示 */
public record ResetPasswordResult(String newPassword) {
}