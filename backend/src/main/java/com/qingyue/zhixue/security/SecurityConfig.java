package com.qingyue.zhixue.security;

import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;

/**
 * 安全链基线：无状态 JWT；两端接口路径分区（/api/portal/**、/api/admin/**）；
 * 公开路径仅认证入口与健康检查，其余默认需认证。
 * RBAC 方法级鉴权（@PreAuthorize hasAuthority 权限码 / super_admin 角色码）。
 */
@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthenticationFilter jwtAuthenticationFilter;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        http
                .csrf(csrf -> csrf.disable())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers(
                                "/ping",
                                "/v3/api-docs/**",
                                "/swagger-ui/**",
                                "/swagger-ui.html"
                        ).permitAll()
                        .requestMatchers("/api/portal/v1/auth/**").permitAll()
                        // 学员端站点信息（品牌名/Logo/描述）为公开信息，游客首页与框架渲染需读取（P-H04）
                        .requestMatchers("/api/portal/v1/site-info").permitAll()
                        // 学员端公开学科列表（P-B01）：注册/个人中心「技术方向」选择与题库浏览游客态都需要
                        .requestMatchers(org.springframework.http.HttpMethod.GET, "/api/portal/v1/subjects").permitAll()
                        .requestMatchers("/api/admin/v1/auth/**").permitAll()
                        // 站内图片回显（/files/**）：<img> 引用无法携带令牌，公开只读且仅限图片对象
                        .requestMatchers("/files/**").permitAll()
                        .anyRequest().authenticated()
                )
                // 未认证统一返回 401 + 业务码 10001（api-rules：真实 HTTP 状态码）
                .exceptionHandling(e -> e.authenticationEntryPoint((request, response, authException) -> {
                    response.setStatus(HttpStatus.UNAUTHORIZED.value());
                    response.setContentType("application/json;charset=UTF-8");
                    response.getWriter().write("{\"code\":10001,\"message\":\"未认证或凭证失效\"}");
                }))
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }
}
