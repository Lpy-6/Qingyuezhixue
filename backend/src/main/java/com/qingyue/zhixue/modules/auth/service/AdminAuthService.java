package com.qingyue.zhixue.modules.auth.service;

import com.qingyue.zhixue.common.constant.AppConstants;
import com.qingyue.zhixue.common.enums.ErrorCode;
import com.qingyue.zhixue.common.exception.BizException;
import com.qingyue.zhixue.modules.auth.dto.AdminLoginRequest;
import com.qingyue.zhixue.modules.auth.dto.AdminLoginResult;
import com.qingyue.zhixue.modules.system.constant.OperationActions;
import com.qingyue.zhixue.modules.system.dto.AdminLoginView;
import com.qingyue.zhixue.modules.system.service.AdminAccountService;
import com.qingyue.zhixue.modules.system.service.OperationLogService;
import com.qingyue.zhixue.modules.system.service.RoleService;
import com.qingyue.zhixue.security.JwtTokenProvider;
import com.qingyue.zhixue.security.LoginUser;
import com.qingyue.zhixue.security.TokenSessionStore;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.util.List;
import java.util.Map;

/**
 * 管理端认证（A-A01 登录 / A-A02 刷新 / A-A03 登出）。
 * 令牌域固定 ADMIN，与学员端互不通用（需求 16.1）；
 * access claims 携带权限码与角色编码快照（RBAC，2.8）；
 * 会话即时失效靠 refresh 快照删除 + access jti 黑名单（结论 85）。
 */
@Service
@RequiredArgsConstructor
public class AdminAuthService {

    private static final String BEARER_PREFIX = "Bearer ";
    private static final LoginUser.Domain DOMAIN = LoginUser.Domain.ADMIN;

    private final AdminAccountService adminAccountService;
    private final RoleService roleService;
    private final OperationLogService operationLogService;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider tokenProvider;
    private final TokenSessionStore sessionStore;

    public AdminLoginResult login(AdminLoginRequest request) {
        String username = request.getUsername().trim();
        if (sessionStore.isLocked(DOMAIN, username)) {
            throw new BizException(ErrorCode.ADMIN_ACCOUNT_LOCKED);
        }
        AdminLoginView user = adminAccountService.findByAccount(username);
        // 账号不存在与密码错误统一 30009，防账号枚举
        if (user == null || !passwordEncoder.matches(request.getPassword(), user.passwordHash())) {
            int fails = sessionStore.recordFailure(DOMAIN, username);
            if (fails >= AppConstants.LOGIN_MAX_FAIL_COUNT) {
                throw new BizException(ErrorCode.ADMIN_ACCOUNT_LOCKED);
            }
            throw new BizException(ErrorCode.ADMIN_ACCOUNT_OR_PASSWORD_WRONG);
        }
        if (user.status() == null || user.status() != 1) {
            throw new BizException(ErrorCode.ADMIN_ACCOUNT_DISABLED);
        }
        sessionStore.clearFailures(DOMAIN, username);
        adminAccountService.markLogin(user.id());
        AdminLoginResult result = issuePair(user.id());
        // 手机号登录时日志记录真实用户名快照（operation_log.username 语义）
        operationLogService.record(user.id(), user.username(), OperationActions.LOG_IN,
                "auth", user.username(), null);
        return result;
    }

    /** 刷新轮换：旧 refreshToken 立即失效，签发新双令牌（A-A02；权限码随新令牌刷新） */
    public AdminLoginResult refresh(String refreshToken) {
        Claims claims = parseRefresh(refreshToken);
        Long userId = sessionStore.getRefreshUser(DOMAIN, claims.getId());
        if (userId == null) {
            throw new BizException(ErrorCode.UNAUTHORIZED);
        }
        AdminLoginView user = adminAccountService.findById(userId);
        if (user == null) {
            throw new BizException(ErrorCode.ADMIN_ACCOUNT_OR_PASSWORD_WRONG);
        }
        if (user.status() == null || user.status() != 1) {
            throw new BizException(ErrorCode.ADMIN_ACCOUNT_DISABLED);
        }
        sessionStore.deleteRefresh(DOMAIN, userId, claims.getId());
        return issuePair(userId);
    }

    /**
     * 登出（A-A03）：access jti 进黑名单、refresh 快照删除、写登出日志；
     * 令牌缺失/失效不报错，保证幂等（重复登出返回成功）。
     */
    public void logout(String authorization, String refreshToken) {
        Long userId = null;
        if (authorization != null && authorization.startsWith(BEARER_PREFIX)) {
            String token = authorization.substring(BEARER_PREFIX.length());
            try {
                Claims claims = tokenProvider.parseIgnoringExpiry(token, DOMAIN, JwtTokenProvider.TYPE_ACCESS);
                userId = tokenProvider.parseUserId(claims);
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
                Long refreshUserId = tokenProvider.parseUserId(claims);
                sessionStore.deleteRefresh(DOMAIN, refreshUserId, claims.getId());
                if (userId == null) {
                    userId = refreshUserId;
                }
            } catch (JwtException | IllegalArgumentException ignored) {
                // 无效 refresh 不影响登出幂等
            }
        }
        // 登出日志（尽力而为：令牌完全失效时记不到操作人则不写）
        if (userId != null) {
            AdminLoginView user = adminAccountService.findById(userId);
            if (user != null) {
                operationLogService.record(userId, user.username(), OperationActions.LOG_OUT,
                        "auth", user.username(), null);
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

    /**
     * 签发双令牌并落 refresh 快照（TTL 与令牌剩余有效期一致）；
     * access claims 携带最新权限码与角色码（登录/刷新均按账号真实 roleId 重查库）。
     */
    private AdminLoginResult issuePair(Long userId) {
        AdminLoginView user = adminAccountService.findById(userId);
        if (user == null) {
            throw new BizException(ErrorCode.ADMIN_ACCOUNT_OR_PASSWORD_WRONG);
        }
        // 权限归属角色，不是账号本身：userId 与 roleId 不保证相等（新增账号后通常不同）
        List<String> permissions = List.copyOf(roleService.getPermissionCodes(user.roleId()));
        String roleCode = roleService.getRoleCode(user.roleId());
        String accessToken = tokenProvider.generateAccess(DOMAIN, userId, Map.of(
                JwtTokenProvider.CLAIM_PERMS, String.join(",", permissions),
                JwtTokenProvider.CLAIM_ROLE, roleCode == null ? "" : roleCode));
        String refreshToken = tokenProvider.generateRefresh(DOMAIN, userId);
        Claims accessClaims = tokenProvider.parse(accessToken, DOMAIN, JwtTokenProvider.TYPE_ACCESS);
        // access jti 登记用户索引：禁用/重置密码时 invalidateUser 可全量拉黑（结论 85）
        sessionStore.recordAccessJti(DOMAIN, userId, accessClaims.getId());
        Claims refreshClaims = tokenProvider.parse(refreshToken, DOMAIN, JwtTokenProvider.TYPE_REFRESH);
        Duration ttl = Duration.ofMillis(refreshClaims.getExpiration().getTime() - System.currentTimeMillis());
        sessionStore.saveRefresh(DOMAIN, refreshClaims.getId(), userId, ttl);
        return new AdminLoginResult(accessToken, refreshToken, permissions, roleCode);
    }
}