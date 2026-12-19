package com.qingyue.zhixue.modules.student.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

/** 学员端个人中心 DTO（04 §4.3，P-M01~P-M06） */
public final class PortalProfileDtos {

    private PortalProfileDtos() {
    }

    public record OauthBindingItem(Long id, String provider, String boundAt) {
    }

    public record ProfileStats(
            long practiceCount,
            long interviewCount,
            long wrongQuestionCount,
            long totalPracticeDays,
            Double accuracyRate,
            long consecutiveDays
    ) {
    }

    public record ProfileView(
            Long id,
            String nickname,
            String mobile,
            String email,
            Integer gender,
            String avatar,
            Long preferredSubjectId,
            String preferredSubjectName,
            boolean guideFinished,
            List<OauthBindingItem> oauthBindings,
            ProfileStats stats
    ) {
    }

    public record UpdateProfileRequest(
            @NotBlank(message = "昵称不能为空")
            @Size(max = 50, message = "昵称不能超过 50 个字符")
            String nickname,
            @Email(message = "邮箱格式不正确")
            @Size(max = 100, message = "邮箱不能超过 100 个字符")
            String email,
            Integer gender,
            @Size(max = 255, message = "头像地址过长")
            String avatar,
            Long preferredSubjectId
    ) {
    }

    public record ChangePasswordRequest(
            @NotBlank(message = "请输入原密码")
            String oldPassword,
            @NotBlank(message = "请输入新密码")
            @Size(min = 6, max = 20, message = "新密码长度为 6~20 位")
            String newPassword
    ) {
    }

    public record RebindMobileRequest(
            @NotBlank(message = "请输入原手机号验证码")
            String oldMobileCode,
            @NotBlank(message = "请输入新手机号")
            @jakarta.validation.constraints.Pattern(regexp = "^1[3-9]\\d{9}$", message = "手机号格式不正确")
            String newMobile,
            @NotBlank(message = "请输入新手机号验证码")
            String newMobileCode
    ) {
    }

    public record GuideFinishRequest(Long preferredSubjectId) {
    }
}