package com.qingyue.zhixue.modules.file.controller;

import com.qingyue.zhixue.common.enums.ErrorCode;
import com.qingyue.zhixue.common.exception.BizException;
import com.qingyue.zhixue.common.response.R;
import com.qingyue.zhixue.modules.file.dto.ImageUploadView;
import com.qingyue.zhixue.modules.file.service.ImageUploadService;
import com.qingyue.zhixue.security.CurrentUserContext;
import com.qingyue.zhixue.security.LoginUser;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/** 学员端文件上传（04 §4.3，P-M08，需登录） */
@Tag(name = "学员端文件")
@RestController
@RequestMapping("/api/portal/v1/files")
@RequiredArgsConstructor
public class PortalFileController {

    private final ImageUploadService imageUploadService;

    @Operation(summary = "P-M08 上传头像", description = "JPG/PNG，≤2MB，返回 /files/ 链接；再通过 P-M02 保存到头像字段")
    @PostMapping(value = "/avatar", consumes = "multipart/form-data")
    public R<ImageUploadView> uploadAvatar(@RequestPart("file") MultipartFile file) {
        LoginUser user = CurrentUserContext.get();
        if (user == null || user.getUserId() == null || user.getDomain() != LoginUser.Domain.PORTAL) {
            throw new BizException(ErrorCode.UNAUTHORIZED);
        }
        return R.ok(new ImageUploadView(imageUploadService.uploadImage(file)));
    }
}