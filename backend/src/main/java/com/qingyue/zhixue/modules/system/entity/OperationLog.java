package com.qingyue.zhixue.modules.system.entity;

import com.baomidou.mybatisplus.annotation.IdType;
import com.baomidou.mybatisplus.annotation.TableId;
import com.baomidou.mybatisplus.annotation.TableName;
import lombok.Data;

import java.time.LocalDateTime;

/**
 * 操作日志（scripts/sql/schema.sql · operation_log）。
 * 审计表：无逻辑删除、无乐观锁；「清空日志」为全站唯一物理删除例外（结论 118）。
 * action 为 E8 中文枚举：登录/登出/新增/修改/删除/禁用启用/审核/导入/导出/重置密码/清空/其他。
 */
@Data
@TableName("operation_log")
public class OperationLog {

    @TableId(type = IdType.AUTO)
    private Long id;

    /** 操作人 → admin_user.id */
    private Long userId;

    /** 操作人用户名快照 */
    private String username;

    /** 操作类型（E8 枚举值） */
    private String action;

    /** 操作对象类型（user/role/setting/log…） */
    private String targetType;

    /** 操作对象描述 */
    private String targetName;

    /** 详情补充 */
    private String detail;

    private String ip;

    /** 操作时间（UTC） */
    private LocalDateTime createdAt;
}