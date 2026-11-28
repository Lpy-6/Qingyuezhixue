package com.qingyue.zhixue.security;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Set;

/**
 * 双端 JWT 认证过滤器：按请求路径判定令牌域（/api/admin/** 为 admin，其余 portal），
 * 校验通过后填充 SecurityContext 与 CurrentUserContext。
 * 登录/刷新等公开路径不在安全链要求内，此处仍会尝试解析以便获取上下文。
 */
@Component
@RequiredArgsConstructor
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private static final String BEARER_PREFIX = "Bearer ";

    private final JwtTokenProvider tokenProvider;
    private final TokenSessionStore sessionStore;

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain filterChain) throws ServletException, IOException {
        try {
            String token = extractToken(request);
            if (token != null) {
                LoginUser.Domain domain = resolveDomain(request);
                Claims claims = tokenProvider.parse(token, domain, JwtTokenProvider.TYPE_ACCESS);
                // 登出后 jti 进黑名单，有效期内也拒绝（结论 85）
                if (sessionStore.isAccessBlacklisted(claims.getId())) {
                    throw new IllegalArgumentException("token blacklisted");
                }
                Long userId = tokenProvider.parseUserId(claims);
                LoginUser user = buildLoginUser(domain, claims, userId);
                CurrentUserContext.set(user);
                // authorities = 权限码 + 角色编码（角色码用于「仅超管」接口的 @PreAuthorize）
                java.util.List<org.springframework.security.core.GrantedAuthority> authorities =
                        new java.util.ArrayList<>(user.getPermissions().stream()
                                .map(p -> (org.springframework.security.core.GrantedAuthority) () -> p)
                                .toList());
                if (user.getRoleCode() != null && !user.getRoleCode().isBlank()) {
                    authorities.add(() -> user.getRoleCode());
                }
                UsernamePasswordAuthenticationToken authentication =
                        new UsernamePasswordAuthenticationToken(user, null, authorities);
                SecurityContextHolder.getContext().setAuthentication(authentication);
            }
        } catch (JwtException | IllegalArgumentException e) {
            SecurityContextHolder.clearContext();
        } finally {
            try {
                filterChain.doFilter(request, response);
            } finally {
                CurrentUserContext.clear();
            }
        }
    }

    private String extractToken(HttpServletRequest request) {
        String header = request.getHeader("Authorization");
        if (header != null && header.startsWith(BEARER_PREFIX)) {
            return header.substring(BEARER_PREFIX.length());
        }
        return null;
    }

    private LoginUser.Domain resolveDomain(HttpServletRequest request) {
        String uri = request.getRequestURI();
        return uri.startsWith("/api/admin/") ? LoginUser.Domain.ADMIN : LoginUser.Domain.PORTAL;
    }

    /** 从 access claims 还原权限码与角色编码快照（RBAC，2.8） */
    private LoginUser buildLoginUser(LoginUser.Domain domain, Claims claims, Long userId) {
        String permsClaim = claims.get(JwtTokenProvider.CLAIM_PERMS, String.class);
        Set<String> perms = permsClaim == null || permsClaim.isBlank()
                ? Set.of() : new HashSet<>(Arrays.asList(permsClaim.split(",")));
        String roleCode = claims.get(JwtTokenProvider.CLAIM_ROLE, String.class);
        return new LoginUser(userId, domain, roleCode, perms);
    }
}
