package com.qingyue.zhixue.modules.system.controller;

import com.qingyue.zhixue.common.response.R;
import com.qingyue.zhixue.modules.system.dto.SystemSettingView;
import com.qingyue.zhixue.modules.system.service.SystemSettingService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/**
 * 学员端站点信息（04 §4.2，P-H04，公开）：
 * 学员端品牌名 / Logo / 平台描述，与管理端系统设置（A-ST01）同一数据源，游客可见。
 */
@Tag(name = "学员端站点信息")
@RestController
@RequestMapping("/api/portal/v1")
@RequiredArgsConstructor
public class PortalSiteController {

    private final SystemSettingService systemSettingService;

    @Operation(summary = "P-H04 站点信息", description = "公开；返回平台名称、描述、Logo 与默认头像，与管理端系统设置联动")
    @GetMapping("/site-info")
    public R<SystemSettingView> siteInfo() {
        return R.ok(systemSettingService.get());
    }
}