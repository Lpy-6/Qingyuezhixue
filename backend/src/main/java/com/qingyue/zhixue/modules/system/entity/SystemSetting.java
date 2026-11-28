package com.qingyue.zhixue.modules.system.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 系统设置（scripts/sql/schema.sql · system_setting）。
 * key-value 表，仅 4 项基本信息；阈值常量不进此表（结论 118 / D6）。
 */
@Data
@TableName("system_setting")
public class SystemSetting {

    @TableId(type = IdType.AUTO)
    private Long id;

    private String configKey;

    private String configValue;

    private String remark;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;
}