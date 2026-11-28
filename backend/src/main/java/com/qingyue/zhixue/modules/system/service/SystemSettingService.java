package com.qingyue.zhixue.modules.system.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.qingyue.zhixue.common.enums.ErrorCode;
import com.qingyue.zhixue.common.exception.BizException;
import com.qingyue.zhixue.modules.system.annotation.OperationLog;
import com.qingyue.zhixue.modules.system.constant.OperationActions;
import com.qingyue.zhixue.modules.system.dto.SystemSettingUpdateRequest;
import com.qingyue.zhixue.modules.system.dto.SystemSettingView;
import com.qingyue.zhixue.modules.system.entity.SystemSetting;
import com.qingyue.zhixue.modules.system.mapper.SystemSettingMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.function.Function;
import java.util.stream.Collectors;

/**
 * 系统设置（A-ST01~A-ST03）：4 项基本信息 key-value upsert；
 * 平台名称必填；Logo/默认头像仅接受站内 /files 链接；
 * 恢复默认值 = 按 config_key 重置为种子值（结论 118 / D6）。
 */
@Service
@RequiredArgsConstructor
public class SystemSettingService {

    public static final String KEY_SITE_NAME = "site_name";
    public static final String KEY_SITE_DESCRIPTION = "site_description";
    public static final String KEY_LOGO_URL = "logo_url";
    public static final String KEY_DEFAULT_AVATAR = "default_avatar";

    /** 恢复默认值（与 schema.sql 种子数据一致） */
    private static final String DEFAULT_SITE_NAME = "轻悦智学平台";

    private static final String FILES_URL_PREFIX = "/files/";

    private final SystemSettingMapper systemSettingMapper;

    /** 登录即可读取（后台框架渲染需要，04 §5.15 放宽口径） */
    public SystemSettingView get() {
        Map<String, String> values = loadValues();
        String siteName = values.getOrDefault(KEY_SITE_NAME, DEFAULT_SITE_NAME);
        return new SystemSettingView(
                siteName.isBlank() ? DEFAULT_SITE_NAME : siteName,
                blankToNull(values.get(KEY_SITE_DESCRIPTION)),
                blankToNull(values.get(KEY_LOGO_URL)),
                blankToNull(values.get(KEY_DEFAULT_AVATAR)));
    }

    @Transactional
    @OperationLog(action = OperationActions.UPDATE, targetType = "setting",
            targetName = "'基本信息'", detail = "'平台名称：' + #request.siteName")
    public SystemSettingView update(SystemSettingUpdateRequest request) {
        String logoUrl = normalizeUrl(request.getLogoUrl(), "Logo");
        String avatarUrl = normalizeUrl(request.getDefaultAvatar(), "默认头像");
        upsert(KEY_SITE_NAME, request.getSiteName().trim(), "平台名称（浏览器标题与 Logo 旁展示）");
        upsert(KEY_SITE_DESCRIPTION, blankToNull(request.getSiteDescription()), "平台描述（多行文本）");
        upsert(KEY_LOGO_URL, logoUrl, "Logo 图片 URL（建议 256×256）");
        upsert(KEY_DEFAULT_AVATAR, avatarUrl, "默认头像 URL（未设置头像时显示）");
        return get();
    }

    /** A-ST03 恢复默认值（二次确认由前端交互承担） */
    @Transactional
    @OperationLog(action = OperationActions.UPDATE, targetType = "setting",
            targetName = "'基本信息'", detail = "'恢复默认值'")
    public SystemSettingView reset() {
        upsert(KEY_SITE_NAME, DEFAULT_SITE_NAME, "平台名称（浏览器标题与 Logo 旁展示）");
        upsert(KEY_SITE_DESCRIPTION, null, "平台描述（多行文本）");
        upsert(KEY_LOGO_URL, null, "Logo 图片 URL（建议 256×256）");
        upsert(KEY_DEFAULT_AVATAR, null, "默认头像 URL（未设置头像时显示）");
        return get();
    }

    private void upsert(String key, String value, String remark) {
        SystemSetting exist = systemSettingMapper.selectOne(
                new LambdaQueryWrapper<SystemSetting>().eq(SystemSetting::getConfigKey, key));
        if (exist == null) {
            SystemSetting setting = new SystemSetting();
            setting.setConfigKey(key);
            setting.setConfigValue(value);
            setting.setRemark(remark);
            LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC);
            setting.setCreatedAt(now);
            setting.setUpdatedAt(now);
            systemSettingMapper.insert(setting);
            return;
        }
        // 恢复默认/清空场景需显式写 null：updateById 默认忽略 null 字段，必须用 UpdateWrapper
        systemSettingMapper.update(null,
                new com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper<SystemSetting>()
                        .eq(SystemSetting::getId, exist.getId())
                        .set(SystemSetting::getConfigValue, value)
                        .set(SystemSetting::getUpdatedAt, LocalDateTime.now(ZoneOffset.UTC)));
    }

    private Map<String, String> loadValues() {
        return systemSettingMapper.selectList(null).stream()
                .collect(Collectors.toMap(SystemSetting::getConfigKey,
                        s -> s.getConfigValue() == null ? "" : s.getConfigValue(),
                        (a, b) -> a));
    }

    /** 图片链接仅接受站内 /files/ 前缀或空（本地开发亦如此，生产同域分区） */
    private String normalizeUrl(String url, String label) {
        String value = url == null || url.isBlank() ? null : url.trim();
        if (value != null && !value.startsWith(FILES_URL_PREFIX)) {
            throw new BizException(ErrorCode.PARAM_INVALID,
                    label + "仅接受站内 /files/ 链接，或留空");
        }
        return value;
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value;
    }
}