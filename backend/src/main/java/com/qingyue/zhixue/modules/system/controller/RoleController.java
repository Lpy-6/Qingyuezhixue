package com.qingyue.zhixue.modules.system.controller;

import com.qingyue.zhixue.common.response.R;
import com.qingyue.zhixue.modules.system.dto.PermissionTreeResult;
import com.qingyue.zhixue.modules.system.dto.RoleCreateRequest;
import com.qingyue.zhixue.modules.system.dto.RoleView;
import com.qingyue.zhixue.modules.system.dto.SavePermissionsRequest;
import com.qingyue.zhixue.modules.system.service.RoleService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * 角色与权限树（04 §5.13，A-L01~A-L05）：仅超管可访问（角色管理不设权限码），
 * 通过角色编码 authority（super_admin）做方法级鉴权。
 */
@Tag(name = "管理端角色权限")
@RestController
@RequestMapping("/api/admin/v1")
@RequiredArgsConstructor
public class RoleController {

    private final RoleService roleService;

    @Operation(summary = "A-L01 角色卡片列表", description = "名称/编码/用户数/描述/权限分组标签")
    @GetMapping("/roles")
    @PreAuthorize("hasAuthority('" + RoleService.SUPER_ADMIN_CODE + "')")
    public R<List<RoleView>> list() {
        return R.ok(roleService.list());
    }

    @Operation(summary = "A-L02 新增角色", description = "code 唯一（30001）")
    @PostMapping("/roles")
    @PreAuthorize("hasAuthority('" + RoleService.SUPER_ADMIN_CODE + "')")
    public R<RoleView> create(@Valid @RequestBody RoleCreateRequest request) {
        return R.ok(roleService.create(request));
    }

    @Operation(summary = "A-L03 删除角色", description = "有用户 30003；预置角色 30004")
    @DeleteMapping("/roles/{id}")
    @PreAuthorize("hasAuthority('" + RoleService.SUPER_ADMIN_CODE + "')")
    public R<Void> delete(@PathVariable Long id) {
        roleService.delete(id);
        return R.ok();
    }

    @Operation(summary = "A-L04 权限树", description = "13 组 46 项全量 + 指定角色已勾选操作点")
    @GetMapping("/permissions/tree")
    @PreAuthorize("hasAuthority('" + RoleService.SUPER_ADMIN_CODE + "')")
    public R<PermissionTreeResult> permissionTree(
            @RequestParam(required = false) Long roleId) {
        return R.ok(roleService.permissionTree(roleId));
    }

    @Operation(summary = "A-L05 保存角色权限", description = "全量覆盖（物理删旧插新）；超管角色不可编辑 30004")
    @PutMapping("/roles/{id}/permissions")
    @PreAuthorize("hasAuthority('" + RoleService.SUPER_ADMIN_CODE + "')")
    public R<Void> savePermissions(@PathVariable Long id,
                                   @Valid @RequestBody SavePermissionsRequest request) {
        roleService.savePermissions(id, request);
        return R.ok();
    }
}