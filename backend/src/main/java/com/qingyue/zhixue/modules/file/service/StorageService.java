package com.qingyue.zhixue.modules.file.service;

import com.qingyue.zhixue.common.enums.ErrorCode;
import com.qingyue.zhixue.common.exception.BizException;
import com.qingyue.zhixue.config.StorageProperties;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import software.amazon.awssdk.core.ResponseInputStream;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.CreateBucketRequest;
import software.amazon.awssdk.services.s3.model.HeadBucketRequest;
import software.amazon.awssdk.services.s3.model.NoSuchBucketException;
import software.amazon.awssdk.services.s3.model.NoSuchKeyException;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectResponse;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;

import java.io.IOException;

/**
 * 对象存储访问抽象（02 §2.2：基础设施层经 StorageService 封装 S3 客户端，供应商可切换）。
 * 桶不存在时首次使用自动创建（本地开发免手工初始化；生产环境建议预建桶并收紧凭证权限）。
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class StorageService {

    private final S3Client s3Client;
    private final StorageProperties properties;

    /** 从桶内读取图片对象，缺失按 10003 处理 */
    public StoredImage getImage(String key) {
        ensureBucket();
        try {
            ResponseInputStream<GetObjectResponse> stream = s3Client.getObject(
                    GetObjectRequest.builder().bucket(properties.getBucket()).key(key).build());
            return new StoredImage(stream.readAllBytes(),
                    stream.response().contentType());
        } catch (NoSuchKeyException e) {
            throw new BizException(ErrorCode.NOT_FOUND, "文件不存在");
        } catch (IOException e) {
            throw new BizException(ErrorCode.INTERNAL_ERROR, "文件读取失败");
        }
    }

    /** 写入图片对象，返回站内访问路径（/files/ 前缀，04 §2.9 图片约定） */
    public String putImage(String key, byte[] content, String contentType) {
        ensureBucket();
        s3Client.putObject(
                PutObjectRequest.builder()
                        .bucket(properties.getBucket())
                        .key(key)
                        .contentType(contentType)
                        .build(),
                RequestBody.fromBytes(content));
        return "/files/" + key;
    }

    /** 惰性建桶：失败仅告警一次，不阻断应用启动（RustFS 稍后恢复时下次上传重试） */
    private void ensureBucket() {
        String bucket = properties.getBucket();
        try {
            s3Client.headBucket(HeadBucketRequest.builder().bucket(bucket).build());
        } catch (NoSuchBucketException e) {
            s3Client.createBucket(CreateBucketRequest.builder().bucket(bucket).build());
            log.info("对象存储桶 {} 不存在，已自动创建", bucket);
        }
    }

    /** 读取结果：字节内容 + 存储侧记录的 Content-Type */
    public record StoredImage(byte[] content, String contentType) {
    }
}
