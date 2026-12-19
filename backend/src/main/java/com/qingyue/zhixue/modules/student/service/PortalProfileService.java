package com.qingyue.zhixue.modules.student.service;

import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import com.qingyue.zhixue.common.enums.ErrorCode;
import com.qingyue.zhixue.common.exception.BizException;
import com.qingyue.zhixue.common.sms.SmsCodeService;
import com.qingyue.zhixue.modules.student.dto.PortalProfileDtos;
import com.qingyue.zhixue.modules.student.entity.Student;
import com.qingyue.zhixue.modules.student.mapper.StudentMapper;
import com.qingyue.zhixue.security.LoginUser;
import com.qingyue.zhixue.security.TokenSessionStore;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

/**
 * 学员端个人中心（04 §4.3，P-M01~P-M06）：
 * 资料查看/修改、改密、改绑手机号、完成新手引导、解绑第三方账号；
 * 改密与改绑成功后调用 TokenSessionStore.invalidateUser 使全部旧令牌失效（结论 85）。
 */
@Service
@RequiredArgsConstructor
public class PortalProfileService {

    private static final ZoneId SHANGHAI = ZoneId.of("Asia/Shanghai");
    private static final LoginUser.Domain DOMAIN = LoginUser.Domain.PORTAL;
    private static final DateTimeFormatter UTC_FORMAT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");
    private static final Map<Integer, String> PROVIDERS = Map.of(1, "wechat", 2, "qq", 3, "github");

    private final StudentMapper studentMapper;
    private final StudentAccountService accountService;
    private final PasswordEncoder passwordEncoder;
    private final SmsCodeService smsCodeService;
    private final TokenSessionStore sessionStore;

    /** P-M01 查看个人信息（包含学习统计、第三方绑定） */
    public PortalProfileDtos.ProfileView getProfile(Long userId) {
        Student student = requireStudent(userId);
        return buildView(student);
    }

    /** P-M02 修改个人资料：字段非空即更新，显式支持清空邮箱 / 头像 / 技术方向 */
    public PortalProfileDtos.ProfileView updateProfile(Long userId, PortalProfileDtos.UpdateProfileRequest request) {
        Student student = requireStudent(userId);
        String nickname = request.nickname() == null ? "" : request.nickname().trim();
        if (nickname.isEmpty()) {
            throw new BizException(ErrorCode.PARAM_INVALID, "昵称不能为空",
                    Map.of("nickname", "昵称不能为空"));
        }
        String email = request.email() == null ? null : request.email().trim();
        if (email != null && email.isEmpty()) {
            email = null;
        }
        if (email != null && accountService.isEmailTaken(email, userId)) {
            throw new BizException(ErrorCode.MOBILE_OR_EMAIL_TAKEN, "该邮箱已被其他账号使用",
                    Map.of("email", "该邮箱已被其他账号使用"));
        }
        Integer gender = request.gender();
        if (gender != null && (gender < 0 || gender > 2)) {
            throw new BizException(ErrorCode.PARAM_INVALID, "性别取值非法",
                    Map.of("gender", "性别取值为 0 保密 / 1 男 / 2 女"));
        }
        String avatar = request.avatar() == null ? null : request.avatar().trim();
        if (avatar != null && avatar.isEmpty()) {
            avatar = null;
        }
        if (avatar != null && !avatar.startsWith("/files/")) {
            throw new BizException(ErrorCode.PARAM_INVALID, "头像地址不合法，请重新上传",
                    Map.of("avatar", "头像仅支持本站上传后返回的 /files/ 链接"));
        }
        Long preferredSubjectId = request.preferredSubjectId();
        if (preferredSubjectId != null) {
            requireEnabledSubject(preferredSubjectId);
        }
        try {
            studentMapper.update(null, new LambdaUpdateWrapper<Student>()
                    .eq(Student::getId, userId)
                    .set(Student::getNickname, nickname)
                    .set(Student::getEmail, email)
                    .set(gender != null, Student::getGender, gender)
                    .set(Student::getAvatar, avatar)
                    .set(Student::getPreferredSubjectId, preferredSubjectId)
                    .set(Student::getUpdatedAt, LocalDateTime.now(ZoneOffset.UTC)));
        } catch (DuplicateKeyException e) {
            throw new BizException(ErrorCode.MOBILE_OR_EMAIL_TAKEN, "该邮箱已被其他账号使用",
                    Map.of("email", "该邮箱已被其他账号使用"));
        }
        return buildView(requireStudent(userId));
    }

    /** P-M03 修改密码：校验原密码，成功后全部旧令牌失效强制重登 */
    public void changePassword(Long userId, PortalProfileDtos.ChangePasswordRequest request) {
        Student student = requireStudent(userId);
        if (!passwordEncoder.matches(request.oldPassword(), student.getPasswordHash())) {
            throw new BizException(ErrorCode.ACCOUNT_OR_PASSWORD_WRONG, "原密码不正确");
        }
        accountService.updatePassword(userId, passwordEncoder.encode(request.newPassword()));
        sessionStore.invalidateUser(DOMAIN, userId);
    }

    /** P-M04 改绑手机号：原号（rebind_old）+ 新号（rebind_new）双验证码校验，成功后旧令牌全失效 */
    @Transactional
    public void rebindMobile(Long userId, PortalProfileDtos.RebindMobileRequest request) {
        Student student = requireStudent(userId);
        String oldMobile = student.getMobile();
        String newMobile = request.newMobile().trim();
        smsCodeService.verify(oldMobile, "rebind_old", request.oldMobileCode());
        if (newMobile.equals(oldMobile)) {
            throw new BizException(ErrorCode.PARAM_INVALID, "新手机号不能与原手机号相同",
                    Map.of("newMobile", "新手机号不能与原手机号相同"));
        }
        smsCodeService.verify(newMobile, "rebind_new", request.newMobileCode());
        if (accountService.isMobileTaken(newMobile)) {
            throw new BizException(ErrorCode.MOBILE_OR_EMAIL_TAKEN, "该手机号已被其他账号使用",
                    Map.of("newMobile", "该手机号已被其他账号使用"));
        }
        try {
            studentMapper.update(null, new LambdaUpdateWrapper<Student>()
                    .eq(Student::getId, userId)
                    .set(Student::getMobile, newMobile)
                    .set(Student::getUpdatedAt, LocalDateTime.now(ZoneOffset.UTC)));
        } catch (DuplicateKeyException e) {
            throw new BizException(ErrorCode.MOBILE_OR_EMAIL_TAKEN, "该手机号已被其他账号使用",
                    Map.of("newMobile", "该手机号已被其他账号使用"));
        }
        smsCodeService.consume(oldMobile, "rebind_old");
        smsCodeService.consume(newMobile, "rebind_new");
        sessionStore.invalidateUser(DOMAIN, userId);
    }

    /** P-M06 完成新手引导（幂等）：可选记录首选技术方向 */
    public void finishGuide(Long userId, PortalProfileDtos.GuideFinishRequest request) {
        requireStudent(userId);
        Long subjectId = request == null ? null : request.preferredSubjectId();
        if (subjectId != null) {
            requireEnabledSubject(subjectId);
        }
        LambdaUpdateWrapper<Student> wrapper = new LambdaUpdateWrapper<Student>()
                .eq(Student::getId, userId)
                .set(Student::getGuideFinished, 1)
                .set(Student::getUpdatedAt, LocalDateTime.now(ZoneOffset.UTC));
        if (subjectId != null) {
            wrapper.set(Student::getPreferredSubjectId, subjectId);
        }
        studentMapper.update(null, wrapper);
    }

    /** P-M05 解除第三方绑定：仅本人，逻辑删除 */
    public void unbindOauth(Long userId, Long bindingId) {
        requireStudent(userId);
        int affected = studentMapper.softDeleteOauthBinding(userId, bindingId);
        if (affected == 0) {
            throw new BizException(ErrorCode.NOT_FOUND, "绑定记录不存在或已解除");
        }
    }

    private Student requireStudent(Long userId) {
        if (userId == null) {
            throw new BizException(ErrorCode.UNAUTHORIZED);
        }
        Student student = accountService.findById(userId);
        if (student == null) {
            throw new BizException(ErrorCode.UNAUTHORIZED, "账号不存在或已注销，请重新登录");
        }
        if (student.getStatus() == null || student.getStatus() != 1) {
            throw new BizException(ErrorCode.ACCOUNT_DISABLED);
        }
        return student;
    }

    private void requireEnabledSubject(Long subjectId) {
        if (studentMapper.countEnabledSubject(subjectId) == 0) {
            throw new BizException(ErrorCode.NOT_FOUND, "所选技术方向不存在或已停用",
                    Map.of("preferredSubjectId", "所选技术方向不存在或已停用"));
        }
    }

    private PortalProfileDtos.ProfileView buildView(Student student) {
        Long id = student.getId();
        List<Long> ids = List.of(id);

        long practiceCount = 0;
        long correctCount = 0;
        List<Map<String, Object>> practiceRows = studentMapper.practiceStats(ids);
        if (!practiceRows.isEmpty()) {
            practiceCount = toLong(practiceRows.get(0).get("practiceCount"));
            correctCount = toLong(practiceRows.get(0).get("correctCount"));
        }
        long interviewCount = 0;
        List<Map<String, Object>> interviewRows = studentMapper.interviewCounts(ids);
        if (!interviewRows.isEmpty()) {
            interviewCount = toLong(interviewRows.get(0).get("interviewCount"));
        }
        long wrongCount = 0;
        List<Map<String, Object>> wrongRows = studentMapper.wrongQuestionCounts(ids);
        if (!wrongRows.isEmpty()) {
            wrongCount = toLong(wrongRows.get(0).get("wrongCount"));
        }
        List<LocalDate> days = studentMapper.distinctPracticeDays(id);
        Double accuracyRate = practiceCount == 0
                ? null
                : Math.round((correctCount * 100.0 / practiceCount) * 10.0) / 10.0;

        String preferredName = student.getPreferredSubjectId() == null
                ? null
                : studentMapper.selectSubjectName(student.getPreferredSubjectId());

        List<PortalProfileDtos.OauthBindingItem> bindings = new ArrayList<>();
        for (Map<String, Object> row : studentMapper.selectOauthBindings(id)) {
            long providerCode = toLong(row.get("provider"));
            Object boundAt = row.get("boundAt");
            bindings.add(new PortalProfileDtos.OauthBindingItem(
                    toLong(row.get("id")),
                    PROVIDERS.getOrDefault((int) providerCode, "unknown"),
                    boundAt instanceof LocalDateTime value ? UTC_FORMAT.format(value) : null));
        }

        return new PortalProfileDtos.ProfileView(
                id,
                student.getNickname(),
                maskMobile(student.getMobile()),
                student.getEmail(),
                student.getGender(),
                student.getAvatar(),
                student.getPreferredSubjectId(),
                preferredName,
                student.getGuideFinished() != null && student.getGuideFinished() == 1,
                bindings,
                new PortalProfileDtos.ProfileStats(
                        practiceCount,
                        interviewCount,
                        wrongCount,
                        days.size(),
                        accuracyRate,
                        streakDays(days)));
    }

    /** 截至昨日（上海日界）的连续学习天数；边界说明同管理端统计口径 */
    private long streakDays(List<LocalDate> daysDesc) {
        if (daysDesc == null || daysDesc.isEmpty()) {
            return 0;
        }
        LocalDate today = LocalDate.now(SHANGHAI);
        LocalDate yesterday = today.minusDays(1);
        LocalDate cursor = daysDesc.get(0).equals(today) || daysDesc.get(0).equals(yesterday)
                ? daysDesc.get(0)
                : null;
        if (cursor == null) {
            return 0;
        }
        long streak = 1;
        for (int i = 1; i < daysDesc.size(); i++) {
            if (daysDesc.get(i).equals(cursor.minusDays(1))) {
                streak++;
                cursor = cursor.minusDays(1);
            } else {
                break;
            }
        }
        return streak;
    }

    private static String maskMobile(String mobile) {
        if (mobile == null || mobile.length() < 7) {
            return mobile == null ? "" : mobile;
        }
        return mobile.substring(0, 3) + "****" + mobile.substring(mobile.length() - 4);
    }

    private static long toLong(Object value) {
        if (value instanceof Number number) {
            return number.longValue();
        }
        return value == null ? 0L : Long.parseLong(value.toString());
    }
}