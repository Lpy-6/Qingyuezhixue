package com.qingyue.zhixue.modules.auth.service;

import com.qingyue.zhixue.common.constant.AppConstants;
import com.qingyue.zhixue.common.enums.ErrorCode;
import com.qingyue.zhixue.common.exception.BizException;
import com.qingyue.zhixue.common.sms.SmsCodeService;
import com.qingyue.zhixue.modules.auth.dto.PortalAuthDtos;
import com.qingyue.zhixue.modules.student.entity.Student;
import com.qingyue.zhixue.modules.student.service.StudentAccountService;
import com.qingyue.zhixue.security.JwtTokenProvider;
import com.qingyue.zhixue.security.LoginUser;
import com.qingyue.zhixue.security.TokenSessionStore;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import lombok.RequiredArgsConstructor;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.util.Map;
import java.util.UUID;

/**
 * 学员端认证（04 §4.1，P-A01~P-A08）。
 * 令牌域固定 PORTAL，与管理端互不通用；access 2h，refresh 按「记住我」14 天滚动 / 2 小时（D4-13）；
 * 改密 / 改绑 / 重置密码通过 TokenSessionStore.invalidateUser 让全部旧令牌即时失效（结论 85）。
 */
@Service
@RequiredArgsConstructor
public class PortalAuthService {

    private static final String BEARER_PREFIX = "Bearer ";
    private static final LoginUser.Domain DOMAIN = LoginUser.Domain.PORTAL;
    private static final String RESET_TOKEN_PREFIX = "reset:token:";
    private static final String IP_RATE_PREFIX = "rate:auth:ip:";

    private final StudentAccountService accountService;
    private final SmsCodeService smsCodeService;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;
    private final TokenSessionStore sessionStore;
    private final StringRedisTemplate redis;

    /** P-A01 发送短信验证码（含用途前置校验） */
    public PortalAuthDtos.SmsCodeResult sendSmsCode(PortalAuthDtos.SmsCodeRequest request, Long currentUserId) {
        String mobile = request.mobile();
        String type = request.type();
        smsCodeService.validateType(type);
        switch (type) {
            case "register" -> {
                if (accountService.isMobileTaken(mobile)) {
                    throw new BizException(ErrorCode.MOBILE_OR_EMAIL_TAKEN, "该手机号已注册，请直接登录");
                }
            }
            case "reset" -> {
                if (!accountService.isMobileTaken(mobile)) {
                    throw new BizException(ErrorCode.NOT_FOUND, "该手机号尚未注册");
                }
            }
            case "rebind_new" -> {
                if (accountService.isMobileTaken(mobile)) {
                    throw new BizException(ErrorCode.MOBILE_OR_EMAIL_TAKEN, "该手机号已被其他账号使用");
                }
            }
            case "rebind_old" -> {
                if (currentUserId == null) {
                    throw new BizException(ErrorCode.UNAUTHORIZED);
                }
                Student current = accountService.findById(currentUserId);
                if (current == null) {
                    throw new BizException(ErrorCode.UNAUTHORIZED);
                }
                String actualMobile = current.getMobile();
                // 个人中心只持有脱敏手机号（P-M01），允许直接传脱敏号，由服务端解析为当前绑定号码
                if (!mobile.equals(actualMobile) && !mobile.equals(maskMobile(actualMobile))) {
                    throw new BizException(ErrorCode.FORBIDDEN, "只能向当前绑定的手机号发送验证码");
                }
                mobile = actualMobile;
            }
            default -> {
                // login：不校验注册态，防手机号枚举（P-A01 规则）
            }
        }
        String code = smsCodeService.send(mobile, type, com.qingyue.zhixue.common.util.IpUtils.clientIp());
        // 开发 mock 模式把验证码随响应返回，前端直接展示；生产模式为 null
        String devCode = smsCodeService.isMock() ? code : null;
        return new PortalAuthDtos.SmsCodeResult(AppConstants.SMS_CODE_TTL_MINUTES * 60, devCode);
    }

    /** P-A02 注册（注册即登录） */
    public PortalAuthDtos.PortalLoginResult register(PortalAuthDtos.RegisterRequest request, String ip) {
        checkIpRate("register", ip, 20);
        if (!Boolean.TRUE.equals(request.agreedProtocol())) {
            throw new BizException(ErrorCode.PARAM_INVALID, "请先阅读并同意《用户协议》和《隐私政策》",
                    Map.of("agreedProtocol", "请勾选同意用户协议和隐私政策"));
        }
        String mobile = request.mobile().trim();
        smsCodeService.verify(mobile, "register", request.code());
        if (accountService.isMobileTaken(mobile)) {
            throw new BizException(ErrorCode.MOBILE_OR_EMAIL_TAKEN, "该手机号已注册，请直接登录");
        }
        Student student;
        try {
            student = accountService.create(mobile, passwordEncoder.encode(request.password()));
        } catch (DuplicateKeyException e) {
            // 并发注册由 uk_student_mobile 兜底
            throw new BizException(ErrorCode.MOBILE_OR_EMAIL_TAKEN, "该手机号已注册，请直接登录");
        }
        return issuePair(student, Duration.ofDays(AppConstants.REFRESH_TOKEN_TTL_DAYS));
    }

    /** P-A03 密码登录：账号支持手机号或邮箱；连续 5 次错误锁 5 分钟 */
    public PortalAuthDtos.PortalLoginResult loginPassword(PortalAuthDtos.PasswordLoginRequest request, String ip) {
        checkIpRate("login", ip, AppConstants.RATE_LIMIT_AUTH_IP_PER_MINUTE);
        String account = request.account().trim();
        if (sessionStore.isLocked(DOMAIN, account)) {
            throw new BizException(ErrorCode.ACCOUNT_LOCKED);
        }
        Student student = accountService.findByAccount(account);
        if (student == null || !passwordEncoder.matches(request.password(), student.getPasswordHash())) {
            int fails = sessionStore.recordFailure(DOMAIN, account);
            if (fails >= AppConstants.LOGIN_MAX_FAIL_COUNT) {
                throw new BizException(ErrorCode.ACCOUNT_LOCKED);
            }
            throw new BizException(ErrorCode.ACCOUNT_OR_PASSWORD_WRONG);
        }
        if (!isEnabled(student)) {
            throw new BizException(ErrorCode.ACCOUNT_DISABLED);
        }
        sessionStore.clearFailures(DOMAIN, account);
        accountService.markLogin(student.getId());
        return issuePair(student, refreshTtl(rememberMe(request.rememberMe())));
    }

    /** P-A04 验证码登录：未注册手机号与验证码错误统一 20003（防枚举） */
    public PortalAuthDtos.PortalLoginResult loginSms(PortalAuthDtos.SmsLoginRequest request, String ip) {
        checkIpRate("login", ip, AppConstants.RATE_LIMIT_AUTH_IP_PER_MINUTE);
        String mobile = request.mobile().trim();
        Student student = accountService.findByMobile(mobile);
        if (student == null) {
            throw new BizException(ErrorCode.ACCOUNT_OR_PASSWORD_WRONG, "手机号未注册或验证码错误");
        }
        smsCodeService.verify(mobile, "login", request.code());
        if (!isEnabled(student)) {
            throw new BizException(ErrorCode.ACCOUNT_DISABLED);
        }
        accountService.markLogin(student.getId());
        return issuePair(student, refreshTtl(rememberMe(request.rememberMe())));
    }

    /** P-A05 找回密码·验证：校验通过发放一次性重置令牌（10 分钟） */
    public PortalAuthDtos.ResetVerifyResult resetVerify(PortalAuthDtos.ResetVerifyRequest request, String ip) {
        checkIpRate("reset", ip, 20);
        Student student = accountService.findByMobile(request.mobile());
        if (student == null) {
            throw new BizException(ErrorCode.NOT_FOUND, "该手机号尚未注册");
        }
        smsCodeService.verify(request.mobile(), "reset", request.code());
        String token = UUID.randomUUID().toString().replace("-", "");
        redis.opsForValue().set(RESET_TOKEN_PREFIX + token, String.valueOf(student.getId()),
                Duration.ofMinutes(AppConstants.RESET_TOKEN_TTL_MINUTES));
        return new PortalAuthDtos.ResetVerifyResult(token);
    }

    /** P-A06 找回密码·重置：令牌一次性使用，成功后全部旧令牌即时失效 */
    public void resetPassword(PortalAuthDtos.ResetPasswordRequest request) {
        String key = RESET_TOKEN_PREFIX + request.resetToken();
        String studentIdValue = redis.opsForValue().get(key);
        if (studentIdValue == null) {
            throw new BizException(ErrorCode.NOT_FOUND, "重置令牌已失效，请重新验证手机号");
        }
        Long studentId = Long.valueOf(studentIdValue);
        Student student = accountService.findById(studentId);
        if (student == null) {
            redis.delete(key);
            throw new BizException(ErrorCode.NOT_FOUND, "账号不存在或已注销");
        }
        accountService.updatePassword(studentId, passwordEncoder.encode(request.newPassword()));
        redis.delete(key);
        sessionStore.invalidateUser(DOMAIN, studentId);
    }

    /** P-A07 刷新令牌：轮换签发新双令牌，旧 refreshToken 立即失效 */
    public PortalAuthDtos.PortalLoginResult refresh(String refreshToken) {
        Claims claims = parseRefresh(refreshToken);
        Long studentId = sessionStore.getRefreshUser(DOMAIN, claims.getId());
        if (studentId == null) {
            throw new BizException(ErrorCode.UNAUTHORIZED);
        }
        Student student = accountService.findById(studentId);
        if (student == null) {
            throw new BizException(ErrorCode.UNAUTHORIZED);
        }
        if (!isEnabled(student)) {
            throw new BizException(ErrorCode.ACCOUNT_DISABLED);
        }
        sessionStore.deleteRefresh(DOMAIN, studentId, claims.getId());
        long remainingMillis = claims.getExpiration().getTime() - System.currentTimeMillis();
        // 原 refresh 剩余时长仍超过 2 小时，说明是「记住我」的长会话，轮换时继续滚动 14 天
        Duration ttl = remainingMillis > Duration.ofHours(AppConstants.REFRESH_TOKEN_SHORT_TTL_HOURS).toMillis()
                ? Duration.ofDays(AppConstants.REFRESH_TOKEN_TTL_DAYS)
                : Duration.ofHours(AppConstants.REFRESH_TOKEN_SHORT_TTL_HOURS);
        return issuePair(student, ttl);
    }

    /** P-A08 登出：access 进黑名单、refresh 快照删除；幂等 */
    public void logout(String authorization, String refreshToken) {
        if (authorization != null && authorization.startsWith(BEARER_PREFIX)) {
            String token = authorization.substring(BEARER_PREFIX.length());
            try {
                Claims claims = tokenProvider.parseIgnoringExpiry(token, DOMAIN, JwtTokenProvider.TYPE_ACCESS);
                Long userId = tokenProvider.parseUserId(claims);
                long remaining = claims.getExpiration().getTime() - System.currentTimeMillis();
                if (remaining > 0) {
                    sessionStore.blacklistAccess(DOMAIN, userId, claims.getId(), Duration.ofMillis(remaining));
                }
            } catch (JwtException | IllegalArgumentException ignored) {
                // 无效 access 不影响登出幂等
            }
        }
        if (refreshToken != null && !refreshToken.isBlank()) {
            try {
                Claims claims = tokenProvider.parse(refreshToken, DOMAIN, JwtTokenProvider.TYPE_REFRESH);
                Long userId = tokenProvider.parseUserId(claims);
                sessionStore.deleteRefresh(DOMAIN, userId, claims.getId());
            } catch (JwtException | IllegalArgumentException ignored) {
                // 无效 refresh 不影响登出幂等
            }
        }
    }

    private Claims parseRefresh(String refreshToken) {
        if (refreshToken == null || refreshToken.isBlank()) {
            throw new BizException(ErrorCode.UNAUTHORIZED);
        }
        try {
            return tokenProvider.parse(refreshToken, DOMAIN, JwtTokenProvider.TYPE_REFRESH);
        } catch (JwtException | IllegalArgumentException e) {
            throw new BizException(ErrorCode.UNAUTHORIZED);
        }
    }

    /** 签发学员端双令牌并登记会话快照 */
    private PortalAuthDtos.PortalLoginResult issuePair(Student student, Duration refreshTtl) {
        String accessToken = tokenProvider.generateAccess(DOMAIN, student.getId());
        String refreshToken = tokenProvider.generateRefresh(DOMAIN, student.getId(), refreshTtl);
        Claims accessClaims = tokenProvider.parse(accessToken, DOMAIN, JwtTokenProvider.TYPE_ACCESS);
        sessionStore.recordAccessJti(DOMAIN, student.getId(), accessClaims.getId());
        Claims refreshClaims = tokenProvider.parse(refreshToken, DOMAIN, JwtTokenProvider.TYPE_REFRESH);
        Duration ttl = Duration.ofMillis(refreshClaims.getExpiration().getTime() - System.currentTimeMillis());
        sessionStore.saveRefresh(DOMAIN, refreshClaims.getId(), student.getId(), ttl);
        return new PortalAuthDtos.PortalLoginResult(accessToken, refreshToken,
                student.getNickname(), student.getAvatar());
    }

    private boolean isEnabled(Student student) {
        return student.getStatus() != null && student.getStatus() == 1;
    }

    private static String maskMobile(String mobile) {
        if (mobile == null || mobile.length() < 7) {
            return mobile;
        }
        return mobile.substring(0, 3) + "****" + mobile.substring(mobile.length() - 4);
    }

    private boolean rememberMe(Boolean rememberMe) {
        // 「记住我」默认勾选（需求 2.2）
        return rememberMe == null || rememberMe;
    }

    private Duration refreshTtl(boolean rememberMe) {
        return rememberMe
                ? Duration.ofDays(AppConstants.REFRESH_TOKEN_TTL_DAYS)
                : Duration.ofHours(AppConstants.REFRESH_TOKEN_SHORT_TTL_HOURS);
    }

    /** 登录 / 注册 / 找回密码按 IP 限频（04 §2.12） */
    private void checkIpRate(String scene, String ip, int limitPerMinute) {
        String key = IP_RATE_PREFIX + scene + ":" + (ip == null || ip.isBlank() ? "unknown" : ip);
        Long count = redis.opsForValue().increment(key);
        long value = count == null ? 1 : count;
        if (value == 1) {
            redis.expire(key, Duration.ofSeconds(AppConstants.RATE_LIMIT_WINDOW_SECONDS));
        }
        if (value > limitPerMinute) {
            throw new BizException(ErrorCode.RATE_LIMITED, "操作过于频繁，请稍后再试");
        }
    }
}