package com.qingyue.zhixue.common.sms;

import com.qingyue.zhixue.common.constant.AppConstants;
import com.qingyue.zhixue.common.enums.ErrorCode;
import com.qingyue.zhixue.common.exception.BizException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;

import java.security.SecureRandom;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;

/**
 * 学员端短信验证码（04 §2.12，P-A01）：
 * 60s 冷却、每日 ≤10 次（上海日界）、6 位数字 TTL 5 分钟、连续校验失败 5 次即失效；
 * 开发期 app.sms.mock=true 时不真实发送，验证码输出到后端日志（application-dev.yml）。
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class SmsCodeService {

    private static final ZoneId SHANGHAI = ZoneId.of("Asia/Shanghai");
    private static final String COOLDOWN_PREFIX = "sms:cooldown:";
    private static final String DAYCOUNT_PREFIX = "sms:daycount:";
    private static final String CODE_PREFIX = "sms:code:";
    private static final String FAIL_PREFIX = "sms:fail:";
    private static final String IP_RATE_PREFIX = "rate:sms:ip:";
    private static final DateTimeFormatter DAY_FORMAT = DateTimeFormatter.ofPattern("yyyyMMdd");
    private static final SecureRandom RANDOM = new SecureRandom();

    private final StringRedisTemplate redis;

    @Value("${app.sms.mock:true}")
    private boolean mock;

    /** 校验用途取值是否合法 */
    public void validateType(String type) {
        if (!java.util.Set.of("register", "login", "reset", "rebind_old", "rebind_new").contains(type)) {
            throw new BizException(ErrorCode.PARAM_INVALID, "验证码用途非法");
        }
    }

    /** 是否处于开发 mock 模式（为 true 时验证码不真实发送，可随接口响应返回给前端展示） */
    public boolean isMock() {
        return mock;
    }

    /** 发送验证码：先校验 IP 限频与手机号冷却 / 日上限，再生成并存入 Redis；返回本次生成的验证码 */
    public String send(String mobile, String type, String ip) {
        validateType(type);
        checkIpRate(ip);
        if (Boolean.TRUE.equals(redis.hasKey(COOLDOWN_PREFIX + mobile))) {
            throw new BizException(ErrorCode.RATE_LIMITED, "验证码发送过于频繁，请 60 秒后再试");
        }
        LocalDate today = LocalDate.now(SHANGHAI);
        String dayKey = DAYCOUNT_PREFIX + mobile + ":" + today.format(DAY_FORMAT);
        Long count = redis.opsForValue().increment(dayKey);
        if (count != null && count == 1) {
            redis.expire(dayKey, secondsUntilNextShanghaiDay());
        }
        if (count != null && count > AppConstants.SMS_DAILY_LIMIT) {
            throw new BizException(ErrorCode.VERIFY_CODE_DAILY_LIMIT);
        }
        String code = String.format("%06d", RANDOM.nextInt(1_000_000));
        String codeKey = CODE_PREFIX + type + ":" + mobile;
        redis.opsForValue().set(codeKey, code, Duration.ofMinutes(AppConstants.SMS_CODE_TTL_MINUTES));
        redis.delete(FAIL_PREFIX + type + ":" + mobile);
        redis.opsForValue().set(COOLDOWN_PREFIX + mobile, "1", Duration.ofSeconds(AppConstants.SMS_COOLDOWN_SECONDS));
        if (mock) {
            log.info("[SMS-MOCK] 发送验证码 type={} mobile={} code={}（开发期仅输出日志，不真实发送）",
                    type, mobile, code);
        } else {
            // 真实短信服务商接入前，生产环境保持占位告警
            log.warn("[SMS] 未接入真实短信服务商，验证码未发送 type={} mobile={}", type, mobile);
        }
        return code;
    }

    /**
     * 校验验证码：错误计数 +1，连续失败 5 次该验证码立即失效；校验通过后一次性消费。
     * 不通过统一抛 20002（验证码错误或已失效）。
     */
    public void verify(String mobile, String type, String code) {
        if (code == null || code.isBlank()) {
            throw new BizException(ErrorCode.VERIFY_CODE_INVALID);
        }
        String codeKey = CODE_PREFIX + type + ":" + mobile;
        String stored = redis.opsForValue().get(codeKey);
        if (stored == null) {
            throw new BizException(ErrorCode.VERIFY_CODE_INVALID);
        }
        if (!stored.equals(code.trim())) {
            String failKey = FAIL_PREFIX + type + ":" + mobile;
            Long fails = redis.opsForValue().increment(failKey);
            if (fails != null && fails == 1) {
                redis.expire(failKey, Duration.ofMinutes(AppConstants.SMS_CODE_TTL_MINUTES));
            }
            if (fails != null && fails >= AppConstants.SMS_MAX_VERIFY_FAIL_COUNT) {
                redis.delete(codeKey);
                redis.delete(failKey);
                throw new BizException(ErrorCode.VERIFY_CODE_INVALID, "验证码错误次数过多，已失效，请重新获取");
            }
            throw new BizException(ErrorCode.VERIFY_CODE_INVALID);
        }
        redis.delete(codeKey);
        redis.delete(FAIL_PREFIX + type + ":" + mobile);
    }

    /** 使验证码提前失效（如改绑成功、重置完成后） */
    public void consume(String mobile, String type) {
        redis.delete(CODE_PREFIX + type + ":" + mobile);
        redis.delete(FAIL_PREFIX + type + ":" + mobile);
    }

    private void checkIpRate(String ip) {
        String key = IP_RATE_PREFIX + (ip == null || ip.isBlank() ? "unknown" : ip);
        Long count = redis.opsForValue().increment(key);
        long value = count == null ? 1 : count;
        if (value == 1) {
            redis.expire(key, Duration.ofHours(1));
        }
        if (value > AppConstants.RATE_LIMIT_SMS_IP_PER_HOUR) {
            throw new BizException(ErrorCode.RATE_LIMITED, "验证码请求过于频繁，请稍后再试");
        }
    }

    private Duration secondsUntilNextShanghaiDay() {
        LocalDateTime now = LocalDateTime.now(SHANGHAI);
        LocalDateTime nextMidnight = now.toLocalDate().plusDays(1).atStartOfDay();
        return Duration.between(now, nextMidnight);
    }
}