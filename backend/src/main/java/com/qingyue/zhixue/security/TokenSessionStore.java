package com.qingyue.zhixue.security;

import com.qingyue.zhixue.common.constant.AppConstants;
import lombok.RequiredArgsConstructor;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

import java.time.Duration;

/**
 * 令牌会话与登录风控的 Redis 存储（04 §2.2 / §2.12，结论 85）：
 * - refresh 快照：登出/轮换即删除，旧 refreshToken 立即失效；
 * - access jti 黑名单：登出后兜底至令牌自然过期；
 * - 登录失败计数：连续 5 次密码错误锁定 5 分钟。
 */
@Component
@RequiredArgsConstructor
public class TokenSessionStore {

    private static final String REFRESH_KEY_PREFIX = "auth:refresh:";
    private static final String BLACKLIST_KEY_PREFIX = "auth:blacklist:";
    private static final String FAIL_KEY_PREFIX = "login:fail:";
    private static final String LOCK_KEY_PREFIX = "login:lock:";
    /** 用户维度 access jti 索引（禁用/重置密码时批量黑名单，结论 85） */
    private static final String USER_ACCESS_KEY_PREFIX = "auth:user-ajti:";
    /** 用户维度 refresh jti 索引 */
    private static final String USER_REFRESH_KEY_PREFIX = "auth:user-rjti:";

    private final StringRedisTemplate redis;

    /** 签发时落 refresh 快照，TTL 与令牌一致；同步登记用户 refresh jti 索引 */
    public void saveRefresh(LoginUser.Domain domain, String jti, Long userId, Duration ttl) {
        redis.opsForValue().set(refreshKey(domain, jti), String.valueOf(userId), ttl);
        String indexKey = userRefreshKey(domain, userId);
        redis.opsForSet().add(indexKey, jti);
        redis.expire(indexKey, ttl);
    }

    /** 快照不存在（已登出/已轮换/过期）返回 null */
    public Long getRefreshUser(LoginUser.Domain domain, String jti) {
        String value = redis.opsForValue().get(refreshKey(domain, jti));
        return value == null ? null : Long.valueOf(value);
    }

    public void deleteRefresh(LoginUser.Domain domain, Long userId, String jti) {
        redis.delete(refreshKey(domain, jti));
        redis.opsForSet().remove(userRefreshKey(domain, userId), jti);
    }

    /** access 进黑名单，TTL 取令牌剩余有效期；同步登记用户 access jti 索引 */
    public void blacklistAccess(LoginUser.Domain domain, Long userId, String jti, Duration remainingTtl) {
        redis.opsForValue().set(BLACKLIST_KEY_PREFIX + jti, "1", remainingTtl);
        String indexKey = userAccessKey(domain, userId);
        redis.opsForSet().add(indexKey, jti);
        // 索引最长存活一个 access 周期，防泄漏
        redis.expire(indexKey, Duration.ofHours(AppConstants.ACCESS_TOKEN_TTL_HOURS));
    }

    /** 签发时登记 access jti 到用户索引（禁用/重置密码时批量黑名单用，结论 85） */
    public void recordAccessJti(LoginUser.Domain domain, Long userId, String jti) {
        String indexKey = userAccessKey(domain, userId);
        redis.opsForSet().add(indexKey, jti);
        // 索引最长存活一个 access 周期，防泄漏
        redis.expire(indexKey, Duration.ofHours(AppConstants.ACCESS_TOKEN_TTL_HOURS));
    }

    public boolean isAccessBlacklisted(String jti) {
        return Boolean.TRUE.equals(redis.hasKey(BLACKLIST_KEY_PREFIX + jti));
    }

    /**
     * 该账号全部令牌即时失效（结论 85：禁用 / 重置密码 / 改密）：
     * refresh 快照全删、access jti 全部进黑名单（TTL 取 access 最大有效期兜底）。
     */
    public void invalidateUser(LoginUser.Domain domain, Long userId) {
        String accessIndex = userAccessKey(domain, userId);
        java.util.Set<String> accessJtis = redis.opsForSet().members(accessIndex);
        if (accessJtis != null) {
            for (String jti : accessJtis) {
                redis.opsForValue().set(BLACKLIST_KEY_PREFIX + jti, "1",
                        Duration.ofHours(AppConstants.ACCESS_TOKEN_TTL_HOURS));
            }
        }
        redis.delete(accessIndex);
        String refreshIndex = userRefreshKey(domain, userId);
        java.util.Set<String> refreshJtis = redis.opsForSet().members(refreshIndex);
        if (refreshJtis != null) {
            for (String jti : refreshJtis) {
                redis.delete(refreshKey(domain, jti));
            }
        }
        redis.delete(refreshIndex);
    }

    public boolean isLocked(LoginUser.Domain domain, String account) {
        return Boolean.TRUE.equals(redis.hasKey(lockKey(domain, account)));
    }

    /**
     * 记录一次密码错误，返回当前连续失败次数；
     * 达到阈值即写入锁定键并清空计数（锁定期满后重新计数）。
     */
    public int recordFailure(LoginUser.Domain domain, String account) {
        String key = failKey(domain, account);
        Long count = redis.opsForValue().increment(key);
        long current = count == null ? 1 : count;
        if (current == 1) {
            redis.expire(key, Duration.ofMinutes(AppConstants.LOGIN_LOCK_MINUTES));
        }
        if (current >= AppConstants.LOGIN_MAX_FAIL_COUNT) {
            redis.opsForValue().set(lockKey(domain, account), "1",
                    Duration.ofMinutes(AppConstants.LOGIN_LOCK_MINUTES));
            redis.delete(key);
        }
        return (int) current;
    }

    public void clearFailures(LoginUser.Domain domain, String account) {
        redis.delete(failKey(domain, account));
    }

    private String refreshKey(LoginUser.Domain domain, String jti) {
        return REFRESH_KEY_PREFIX + domain.name().toLowerCase() + ":" + jti;
    }

    private String userAccessKey(LoginUser.Domain domain, Long userId) {
        return USER_ACCESS_KEY_PREFIX + domain.name().toLowerCase() + ":" + userId;
    }

    private String userRefreshKey(LoginUser.Domain domain, Long userId) {
        return USER_REFRESH_KEY_PREFIX + domain.name().toLowerCase() + ":" + userId;
    }

    private String failKey(LoginUser.Domain domain, String account) {
        return FAIL_KEY_PREFIX + domain.name().toLowerCase() + ":" + account;
    }

    private String lockKey(LoginUser.Domain domain, String account) {
        return LOCK_KEY_PREFIX + domain.name().toLowerCase() + ":" + account;
    }
}