package com.qingyue.zhixue.modules.system.dto;

import jakarta.validation.constraints.NotNull;
import lombok.Data;

import java.util.List;

/** A-L05 保存角色权限：全量覆盖（物理删旧插新，单事务） */
@Data
public class SavePermissionsRequest {

    /** 勾选的操作点 id 集合（组节点 id 由后端过滤） */
    @NotNull(message = "权限项不能为空")
    private List<Long> permissionIds;
}