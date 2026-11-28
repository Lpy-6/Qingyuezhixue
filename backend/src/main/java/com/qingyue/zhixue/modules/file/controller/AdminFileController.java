package com.qingyue.zhixue.modules.file.controller;

import com.qingyue.zhixue.common.response.R;
import com.qingyue.zhixue.modules.file.dto.ImageUploadView;
import com.qingyue.zhixue.modules.file.service.ImageUploadService;
import com.qingyue.zhixue.modules.system.annotation.OperationLog;
import com.qingyue.zhixue.modules.system.constant.OperationActions;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

/**
 * 管理端文件上传（04 §5.17，A-F01）。
 * 权限 system:setting（Logo / 默认头像）；course:add 为封面本地图预留（一期封面为外链）。
 */
@Tag(name = "管理端文件")
@RestController
@RequestMapping("/api/admin/v1/files")
@RequiredArgsConstructor
public class AdminFileController {

    private final ImageUploadService imageUploadService;

    @Operation(summary = "A-F01 上传图片", description = "JPG/PNG，≤2MB，服务端生成对象名；返回站内 /files/ 链接")
    @PostMapping(value = "/image", consumes = "multipart/form-data")
    @PreAuthorize("hasAuthority('system:setting') or hasAuthority('course:add')")
    @OperationLog(action = OperationActions.CREATE, targetType = "file",
            targetName = "'图片上传'", detail = "'上传站内图片（A-F01）'")
    public R<ImageUploadView> uploadImage(@RequestPart("file") MultipartFile file) {
        return R.ok(new ImageUploadView(imageUploadService.uploadImage(file)));
    }
}
