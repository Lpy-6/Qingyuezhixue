package com.qingyue.zhixue.modules.file.controller;

import com.qingyue.zhixue.common.enums.ErrorCode;
import com.qingyue.zhixue.common.exception.BizException;
import com.qingyue.zhixue.modules.file.service.StorageService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;
import java.util.Locale;
import java.util.regex.Pattern;

/**
 * 站内图片读取（04 §2.9）：/files/{对象名} 直接回显 RustFS 图片，双端 <img> 可无令牌引用。
 * 仅放行 image/ 前缀对象且严格字符白名单，防路径穿越与桶内越权读取。
 */
@Tag(name = "站内图片")
@RestController
@RequiredArgsConstructor
public class FileViewController {

    /** 对象名白名单：image/ 前缀 + 字母数字 / . _ -（服务端生成的 UUID 路径必然满足） */
    private static final Pattern KEY_PATTERN = Pattern.compile("^image/[A-Za-z0-9._/-]{1,200}$");

    private final StorageService storageService;

    @Operation(summary = "站内图片访问", description = "/files/** 公开读取，仅站点图片对象；生产由 Nginx 同域透传")
    @GetMapping("/files/{*key}")
    public ResponseEntity<byte[]> view(@PathVariable("key") String rawKey) {
        String key = rawKey.startsWith("/") ? rawKey.substring(1) : rawKey;
        if (!KEY_PATTERN.matcher(key).matches() || key.contains("..")) {
            throw new BizException(ErrorCode.NOT_FOUND, "文件不存在");
        }
        StorageService.StoredImage image = storageService.getImage(key);
        MediaType mediaType = key.toLowerCase(Locale.ROOT).endsWith(".png")
                ? MediaType.IMAGE_PNG : MediaType.IMAGE_JPEG;
        return ResponseEntity.ok()
                .contentType(mediaType)
                .cacheControl(CacheControl.maxAge(Duration.ofDays(7)).cachePublic())
                .body(image.content());
    }
}
