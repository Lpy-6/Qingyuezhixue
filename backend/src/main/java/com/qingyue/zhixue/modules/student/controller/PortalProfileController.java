package com.qingyue.zhixue.modules.student.controller;

import com.qingyue.zhixue.common.response.R;
import com.qingyue.zhixue.modules.student.dto.PortalProfileDtos;
import com.qingyue.zhixue.modules.student.service.PortalProfileService;
import com.qingyue.zhixue.security.CurrentUserContext;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** 学员端个人中心（04 §4.3，P-M01~P-M06，需登录） */
@Tag(name = "学员端个人中心")
@RestController
@RequestMapping("/api/portal/v1/profile")
@RequiredArgsConstructor
public class PortalProfileController {

    private final PortalProfileService portalProfileService;

    @Operation(summary = "P-M01 查看个人信息", description = "含脱敏手机号、学习统计、第三方绑定列表")
    @GetMapping
    public R<PortalProfileDtos.ProfileView> getProfile() {
        return R.ok(portalProfileService.getProfile(CurrentUserContext.getUserId()));
    }

    @Operation(summary = "P-M02 修改个人资料", description = "昵称必填；邮箱唯一；头像仅接受站内 /files/ 链接；技术方向须为启用学科")
    @PutMapping
    public R<PortalProfileDtos.ProfileView> updateProfile(@Valid @RequestBody PortalProfileDtos.UpdateProfileRequest request) {
        return R.ok(portalProfileService.updateProfile(CurrentUserContext.getUserId(), request));
    }

    @Operation(summary = "P-M03 修改密码", description = "校验原密码，成功后全部旧令牌失效，需重新登录")
    @PutMapping("/password")
    public R<Void> changePassword(@Valid @RequestBody PortalProfileDtos.ChangePasswordRequest request) {
        portalProfileService.changePassword(CurrentUserContext.getUserId(), request);
        return R.ok();
    }

    @Operation(summary = "P-M04 改绑手机号", description = "原号 rebind_old + 新号 rebind_new 双验证码校验，成功后全部旧令牌失效")
    @PostMapping("/mobile/rebind")
    public R<Void> rebindMobile(@Valid @RequestBody PortalProfileDtos.RebindMobileRequest request) {
        portalProfileService.rebindMobile(CurrentUserContext.getUserId(), request);
        return R.ok();
    }

    @Operation(summary = "P-M05 解除第三方绑定", description = "仅本人，逻辑删除")
    @DeleteMapping("/oauth-bindings/{bindingId}")
    public R<Void> unbindOauth(@PathVariable Long bindingId) {
        portalProfileService.unbindOauth(CurrentUserContext.getUserId(), bindingId);
        return R.ok();
    }

    @Operation(summary = "P-M06 完成新手引导", description = "置 guide_finished=1（幂等），可选记录首选技术方向")
    @PostMapping("/guide")
    public R<Void> finishGuide(@RequestBody(required = false) PortalProfileDtos.GuideFinishRequest request) {
        portalProfileService.finishGuide(CurrentUserContext.getUserId(), request);
        return R.ok();
    }
}