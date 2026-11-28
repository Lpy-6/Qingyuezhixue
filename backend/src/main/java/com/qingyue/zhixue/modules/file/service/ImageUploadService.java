package com.qingyue.zhixue.modules.file.service;

import com.qingyue.zhixue.common.constant.AppConstants;
import com.qingyue.zhixue.common.enums.ErrorCode;
import com.qingyue.zhixue.common.exception.BizException;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import java.util.UUID;

/**
 * 图片上传（A-F01）：仅 JPG/PNG，服务端生成对象名（不信任原始文件名）。
 * 校验口径（2026-11-28 修订，04 §2.9）：类型 + 大小 + 可解码 + 边长上限强校验；
 * 256×256 为建议值（需求 10.16「建议 256×256」），只提示不裁剪、不强制精确像素。
 */
@Service
@RequiredArgsConstructor
public class ImageUploadService {

    private static final DateTimeFormatter KEY_DATE_FORMAT = DateTimeFormatter.ofPattern("yyyyMMdd");

    private final StorageService storageService;

    /** 校验并落盘，返回站内 /files/ 链接 */
    public String uploadImage(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BizException(ErrorCode.FILE_INVALID, "请选择要上传的图片文件");
        }
        if (file.getSize() > AppConstants.UPLOAD_IMAGE_MAX_BYTES) {
            throw new BizException(ErrorCode.FILE_INVALID,
                    "图片大小不能超过 " + AppConstants.UPLOAD_IMAGE_MAX_BYTES / 1024 / 1024 + "MB");
        }
        byte[] content;
        try {
            content = file.getBytes();
        } catch (IOException e) {
            throw new BizException(ErrorCode.FILE_INVALID, "图片读取失败，请重新选择文件");
        }
        // 以真实解码结果判定格式，防止伪造扩展名 / Content-Type
        BufferedImage image;
        try {
            image = ImageIO.read(new ByteArrayInputStream(content));
        } catch (IOException e) {
            image = null;
        }
        if (image == null) {
            throw new BizException(ErrorCode.FILE_INVALID, "仅支持 JPG / PNG 格式的图片");
        }
        if (image.getWidth() > AppConstants.UPLOAD_IMAGE_MAX_PIXELS
                || image.getHeight() > AppConstants.UPLOAD_IMAGE_MAX_PIXELS) {
            throw new BizException(ErrorCode.FILE_INVALID,
                    "图片边长不能超过 " + AppConstants.UPLOAD_IMAGE_MAX_PIXELS + " 像素");
        }
        String ext = isPng(file, image) ? "png" : "jpg";
        if (!"png".equals(ext) && !isJpg(file)) {
            throw new BizException(ErrorCode.FILE_INVALID, "仅支持 JPG / PNG 格式的图片");
        }
        String date = LocalDate.now(ZoneOffset.UTC).format(KEY_DATE_FORMAT);
        String key = "image/" + date + "/" + UUID.randomUUID().toString().replace("-", "") + "." + ext;
        return storageService.putImage(key, content, "png".equals(ext) ? "image/png" : "image/jpeg");
    }

    /** PNG 判定：扩展名或 Content-Type 命中，且解码后含透明通道特征 */
    private boolean isPng(MultipartFile file, BufferedImage image) {
        String name = file.getOriginalFilename() == null
                ? "" : file.getOriginalFilename().toLowerCase(Locale.ROOT);
        String type = file.getContentType() == null ? "" : file.getContentType().toLowerCase(Locale.ROOT);
        return name.endsWith(".png") || type.contains("png")
                || (name.isEmpty() && !type.contains("jpeg") && !type.contains("jpg")
                    && image.getType() == BufferedImage.TYPE_INT_ARGB);
    }

    /** JPG 判定：仅信任可识别的原始特征，真实格式已由 ImageIO 解码兜底 */
    private boolean isJpg(MultipartFile file) {
        String name = file.getOriginalFilename() == null
                ? "" : file.getOriginalFilename().toLowerCase(Locale.ROOT);
        String type = file.getContentType() == null ? "" : file.getContentType().toLowerCase(Locale.ROOT);
        return name.isEmpty() || name.endsWith(".jpg") || name.endsWith(".jpeg")
                || type.contains("jpeg") || type.contains("jpg");
    }
}
