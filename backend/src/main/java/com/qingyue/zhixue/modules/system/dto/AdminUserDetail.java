package com.qingyue.zhixue.modules.system.dto;

import com.qingyue.zhixue.common.response.PageResult;

/** A-M08 用户详情 + 最近操作日志 */
public record AdminUserDetail(AdminUserView user, PageResult<OperationLogView> logs) {
}