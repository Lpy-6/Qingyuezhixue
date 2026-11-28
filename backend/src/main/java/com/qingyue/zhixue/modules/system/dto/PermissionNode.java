package com.qingyue.zhixue.modules.system.dto;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.util.List;

/** A-L04 权限树节点（两级：组 → 操作点） */
@JsonInclude(JsonInclude.Include.NON_NULL)
public record PermissionNode(
        Long id,
        String name,
        String code,
        Integer type,
        List<PermissionNode> children
) {
}