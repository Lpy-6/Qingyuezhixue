package com.qingyue.zhixue.modules.system.annotation;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

/**
 * 管理端操作日志标记（04 §5.14）：标注在管理端写操作的服务/控制器方法上，
 * 由 AdminOperationLogAspect 在成功返回后写入 operation_log。
 * action/targetType 固定；targetName/detail 支持 SpEL（可引用方法参数与方法返回值 #result）。
 */
@Retention(RetentionPolicy.RUNTIME)
@Target(ElementType.METHOD)
public @interface OperationLog {

    /** 操作类型（E8 中文枚举：登录/登出/新增/修改/删除/禁用启用/审核/导入/导出/重置密码/清空/其他） */
    String action();

    /** 操作对象类型（user/role/setting/log…） */
    String targetType();

    /** 操作对象描述；支持 SpEL，空串时回退 targetType */
    String targetName() default "";

    /** 详情补充；支持 SpEL，空串时不记录 */
    String detail() default "";
}