package com.qingyue.zhixue.modules.system.controller;

import com.qingyue.zhixue.common.response.PageResult;
import com.qingyue.zhixue.common.response.R;
import com.qingyue.zhixue.modules.system.dto.AdminUserCreateRequest;
import com.qingyue.zhixue.modules.system.dto.AdminUserDetail;
import com.qingyue.zhixue.modules.system.dto.AdminUserUpdateRequest;
import com.qingyue.zhixue.modules.system.dto.AdminUserView;
import com.qingyue.zhixue.modules.system.dto.BatchIdsRequest;
import com.qingyue.zhixue.modules.system.dto.BatchOperationResult;
import com.qingyue.zhixue.modules.system.dto.BatchStatusRequest;
import com.qingyue.zhixue.modules.system.dto.ResetPasswordResult;
import com.qingyue.zhixue.modules.system.service.AdminUserService;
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

/**
 * 后台用户管理（04 §5.12，A-M01~A-M08，前缀 /api/admin/v1）。
 * 权限：user:view / add / edit / disable；操作日志由服务层 @OperationLog 记录。
 */
@Tag(name = "管理端用户管理")
@RestController
@RequestMapping("/api/admin/v1/users")
@RequiredArgsConstructor
public class AdminUserController {

    private final AdminUserService adminUserService;

    @Operation(summary = "A-M01 用户列表", description = "keyword 匹配用户名/手机号；roleId/status 筛选")
    @GetMapping
    @PreAuthorize("hasAuthority('user:view')")
    public R<PageResult<AdminUserView>> page(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Long roleId,
            @RequestParam(required = false) Integer status,
            @RequestParam(required = false) Long page,
            @RequestParam(required = false) Long pageSize) {
        return R.ok(adminUserService.page(keyword, roleId, status, page, pageSize));
    }

    @Operation(summary = "A-M02 新增用户", description = "角色下拉不含超管，服务端双重防提权校验")
    @PostMapping
    @PreAuthorize("hasAuthority('user:add')")
    public R<AdminUserView> create(@Valid @RequestBody AdminUserCreateRequest request) {
        return R.ok(adminUserService.create(request));
    }

    @Operation(summary = "A-M03 编辑用户", description = "内置超管角色只读（30004）")
    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('user:edit')")
    public R<AdminUserView> update(@PathVariable Long id,
                                   @Valid @RequestBody AdminUserUpdateRequest request) {
        return R.ok(adminUserService.update(id, request));
    }

    @Operation(summary = "A-M04 批量启用/禁用", description = "禁用后会话即时失效；内置账号部分成功语义")
    @PutMapping("/batch-status")
    @PreAuthorize("hasAuthority('user:edit')")
    public R<BatchOperationResult> batchStatus(@Valid @RequestBody BatchStatusRequest request) {
        return R.ok(adminUserService.batchStatus(request));
    }

    @Operation(summary = "A-M05 删除用户", description = "逻辑删除；内置超管与当前登录人不可删")
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('user:disable')")
    public R<Void> delete(@PathVariable Long id) {
        adminUserService.delete(id);
        return R.ok();
    }

    @Operation(summary = "A-M06 批量删除", description = "内置账号逐条失败，部分成功语义")
    @PostMapping("/batch-delete")
    @PreAuthorize("hasAuthority('user:disable')")
    public R<BatchOperationResult> batchDelete(@Valid @RequestBody BatchIdsRequest request) {
        return R.ok(adminUserService.batchDelete(request.getIds()));
    }

    @Operation(summary = "A-M07 重置密码", description = "重置为应用配置默认密码，明文仅此一次展示；会话即时失效")
    @PostMapping("/{id}/reset-password")
    @PreAuthorize("hasAuthority('user:edit')")
    public R<ResetPasswordResult> resetPassword(@PathVariable Long id) {
        return R.ok(new ResetPasswordResult(adminUserService.resetPassword(id).newPassword()));
    }

    @Operation(summary = "A-M08 用户详情", description = "详情 + 该用户最近操作日志（分页）")
    @GetMapping("/{id}/detail")
    @PreAuthorize("hasAuthority('user:view')")
    public R<AdminUserDetail> detail(
            @PathVariable Long id,
            @RequestParam(required = false) Long logPage,
            @RequestParam(required = false) Long logPageSize) {
        return R.ok(adminUserService.detail(id, logPage, logPageSize));
    }
}