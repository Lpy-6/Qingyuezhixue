package com.qingyue.zhixue.modules.system.constant;

import java.util.Set;

/**
 * 操作日志 action 枚举值（04 §5.14 E8 / schema operation_log.action 注释）。
 * 存库与筛选均使用精确枚举值，细粒度说明写 detail。
 */
public final class OperationActions {

    public static final String LOG_IN = "登录";
    public static final String LOG_OUT = "登出";
    public static final String CREATE = "新增";
    public static final String UPDATE = "修改";
    public static final String DELETE = "删除";
    public static final String STATUS_CHANGE = "禁用启用";
    public static final String AUDIT = "审核";
    public static final String IMPORT = "导入";
    public static final String EXPORT = "导出";
    public static final String RESET_PASSWORD = "重置密码";
    public static final String CLEAR = "清空";
    public static final String OTHER = "其他";

    /** 全部合法枚举值（A-G01 action 筛选校验用） */
    public static final Set<String> ALL = Set.of(
            LOG_IN, LOG_OUT, CREATE, UPDATE, DELETE, STATUS_CHANGE,
            AUDIT, IMPORT, EXPORT, RESET_PASSWORD, CLEAR, OTHER);

    private OperationActions() {
    }
}