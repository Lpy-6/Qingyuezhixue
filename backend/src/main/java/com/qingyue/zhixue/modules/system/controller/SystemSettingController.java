package com.qingyue.zhixue.modules.system.controller;

import com.qingyue.zhixue.common.response.R;
import com.qingyue.zhixue.modules.system.dto.SystemSettingUpdateRequest;
import com.qingyue.zhixue.modules.system.dto.SystemSettingView;
import com.qingyue.zhixue.modules.system.service.SystemSettingService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 系统设置（04 §5.15，A-ST01~A-ST03）：
 * 读取登录即可（后台框架渲染需要）；保存与恢复默认需 system:setting 权限码。
 */
@Tag(name = "管理端系统设置")
@RestController
@RequestMapping("/api/admin/v1/settings")
@RequiredArgsConstructor
public class SystemSettingController {

    private final SystemSettingService systemSettingService;

    @Operation(summary = "A-ST01 读取设置", description = "登录即可；4 项基本信息")
    @GetMapping
    public R<SystemSettingView> get() {
        return R.ok(systemSettingService.get());
    }

    @Operation(summary = "A-ST02 保存设置", description = "平台名称必填；Logo/默认头像仅站内 /files 链接")
    @PutMapping
    @PreAuthorize("hasAuthority('system:setting')")
    public R<SystemSettingView> update(@Valid @RequestBody SystemSettingUpdateRequest request) {
        return R.ok(systemSettingService.update(request));
    }

    @Operation(summary = "A-ST03 恢复默认值", description = "按 config_key 重置为种子值")
    @PostMapping("/reset")
    @PreAuthorize("hasAuthority('system:setting')")
    public R<SystemSettingView> reset() {
        return R.ok(systemSettingService.reset());
    }
}