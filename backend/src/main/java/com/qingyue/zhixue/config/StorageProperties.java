package com.qingyue.zhixue.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * 对象存储配置（D16：RustFS，S3 兼容协议）。
 * 密钥全部走环境变量，不落库、不硬编码（02 §2.4 配置与密钥）。
 */
@Data
@ConfigurationProperties(prefix = "app.storage")
public class StorageProperties {

    /** S3 API 端点，如 http://localhost:9000 */
    private String endpoint;

    /** 访问凭证（本地为 RustFS root 用户） */
    private String accessKey;

    /** 秘密凭证 */
    private String secretKey;

    /** 图片存放桶名 */
    private String bucket;

    /** 区域：RustFS 不校验区域值，保持 S3 SDK 必填占位 */
    private String region = "us-east-1";
}
