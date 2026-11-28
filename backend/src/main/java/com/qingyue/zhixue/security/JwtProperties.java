package com.qingyue.zhixue.security;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;

/** JWT 配置：密钥只走环境变量/配置文件，不落库（4.6 目录约定）。 */
@Data
@ConfigurationProperties(prefix = "app.jwt")
public class JwtProperties {

    /** HS256 签名密钥，生产环境必须由环境变量提供 */
    private String secret;

    /** access 令牌有效期（分钟） */
    private long accessTtlMinutes = 120;

    /** refresh 令牌有效期（天） */
    private long refreshTtlDays = 14;
}
