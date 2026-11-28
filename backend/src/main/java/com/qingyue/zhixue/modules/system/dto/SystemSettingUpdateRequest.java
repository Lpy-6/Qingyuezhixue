package com.qingyue.zhixue.modules.system.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Data;

/** A-ST02 保存系统设置（平台名称必填，10.16；Logo/默认头像仅站内 /files 链接） */
@Data
public class SystemSettingUpdateRequest {

    @NotBlank(message = "平台名称不能为空")
    @Size(max = 50, message = "平台名称不能超过 50 字")
    private String siteName;

    @Size(max = 1000, message = "平台描述不能超过 1000 字")
    private String siteDescription;

    /** 站内 /files/ 链接或空（上传能力随 A-F01 文件模块接入） */
    @Size(max = 500, message = "Logo 链接不能超过 500 字")
    private String logoUrl;

    @Size(max = 500, message = "默认头像链接不能超过 500 字")
    private String defaultAvatar;
}