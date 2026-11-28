package com.qingyue.zhixue.modules.system.dto;

import java.util.List;

/** A-L04 响应：权限树全量 + 该角色已勾选的操作点 id */
public record PermissionTreeResult(List<PermissionNode> tree, List<Long> checkedIds) {
}