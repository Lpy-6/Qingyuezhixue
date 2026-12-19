package com.qingyue.zhixue.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.stereotype.Component;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Date;
import java.util.Map;
import java.util.UUID;

/**
 * JWT 签发与校验（双端令牌域：claim 里带 domain，互不通用，需求 16.1）。
 * 每枚令牌携带 jti，配合 TokenSessionStore 实现登出黑名单与刷新快照（结论 85）。
 */
@Component
@EnableConfigurationProperties(JwtProperties.class)
public class JwtTokenProvider {

    public static final String CLAIM_DOMAIN = "domain";
    public static final String CLAIM_TYPE = "type";

    public static final String TYPE_ACCESS = "access";
    public static final String TYPE_REFRESH = "refresh";

    private final SecretKey key;
    private final JwtProperties properties;

    public JwtTokenProvider(JwtProperties properties) {
        this.properties = properties;
        this.key = Keys.hmacShaKeyFor(properties.getSecret().getBytes(StandardCharsets.UTF_8));
    }

    /** access 令牌携带权限码与角色编码（RBAC 快照，仅 access 携带） */
    public static final String CLAIM_PERMS = "perms";
    public static final String CLAIM_ROLE = "role";

    public String generateAccess(LoginUser.Domain domain, Long userId, Map<String, Object> extraClaims) {
        return generate(domain, userId, TYPE_ACCESS,
                Duration.ofMinutes(properties.getAccessTtlMinutes()), extraClaims);
    }

    /** 兼容入口：无额外 claims 的 access 令牌 */
    public String generateAccess(LoginUser.Domain domain, Long userId) {
        return generateAccess(domain, userId, Map.of());
    }

    public String generateRefresh(LoginUser.Domain domain, Long userId) {
        return generate(domain, userId, TYPE_REFRESH,
                Duration.ofDays(properties.getRefreshTtlDays()), Map.of());
    }

    /** 指定 refresh 有效期（学员端「记住我」14 天 / 不记住 2 小时，D4-13） */
    public String generateRefresh(LoginUser.Domain domain, Long userId, Duration ttl) {
        return generate(domain, userId, TYPE_REFRESH, ttl, Map.of());
    }

    /** 解析并校验签名；domain 不匹配视为无效（双端令牌互不通用）。 */
    public Claims parse(String token, LoginUser.Domain domain, String type) {
        Claims claims = Jwts.parser()
                .verifyWith(key)
                .build()
                .parseSignedClaims(token)
                .getPayload();
        if (!domain.name().equals(claims.get(CLAIM_DOMAIN, String.class))
                || !type.equals(claims.get(CLAIM_TYPE, String.class))) {
            throw new IllegalArgumentException("token domain/type mismatch");
        }
        return claims;
    }

    public Long parseUserId(Claims claims) {
        return Long.valueOf(claims.getSubject());
    }

    /**
     * 登出专用解析：access 令牌已过期时仍取出 jti 进黑名单兜底，
     * 签名/域/类型不符依旧视为无效。
     */
    public Claims parseIgnoringExpiry(String token, LoginUser.Domain domain, String type) {
        try {
            return parse(token, domain, type);
        } catch (ExpiredJwtException e) {
            Claims claims = e.getClaims();
            if (!domain.name().equals(claims.get(CLAIM_DOMAIN, String.class))
                    || !type.equals(claims.get(CLAIM_TYPE, String.class))) {
                throw new IllegalArgumentException("token domain/type mismatch");
            }
            return claims;
        }
    }

    private String generate(LoginUser.Domain domain, Long userId, String type, Duration ttl,
                            Map<String, Object> extraClaims) {
        Date now = new Date();
        return Jwts.builder()
                .id(UUID.randomUUID().toString())
                .subject(String.valueOf(userId))
                .claims(Map.of(CLAIM_DOMAIN, domain.name(), CLAIM_TYPE, type))
                .claims(extraClaims)
                .issuedAt(now)
                .expiration(Date.from(now.toInstant().plus(ttl)))
                .signWith(key)
                .compact();
    }
}
