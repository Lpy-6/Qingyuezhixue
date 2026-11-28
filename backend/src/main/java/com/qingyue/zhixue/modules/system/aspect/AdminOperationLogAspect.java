package com.qingyue.zhixue.modules.system.aspect;

import com.qingyue.zhixue.modules.system.annotation.OperationLog;
import com.qingyue.zhixue.modules.system.service.OperationLogService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.aspectj.lang.reflect.MethodSignature;
import org.springframework.expression.spel.standard.SpelExpressionParser;
import org.springframework.expression.spel.support.StandardEvaluationContext;
import org.springframework.stereotype.Component;

/**
 * 管理端操作日志切面：@OperationLog 标记的方法成功返回后写 operation_log。
 * 业务异常不记录（失败操作不入审计）；日志记录自身失败仅告警，不影响业务响应。
 * 登录/登出/清空/导出等需要携带操作人快照的动作由业务代码手动调用 OperationLogService。
 */
@Slf4j
@Aspect
@Component
@RequiredArgsConstructor
public class AdminOperationLogAspect {

    private final OperationLogService operationLogService;

    @Around("@annotation(operationLog)")
    public Object around(ProceedingJoinPoint joinPoint, OperationLog operationLog) throws Throwable {
        Object result = joinPoint.proceed();
        try {
            writeLog(joinPoint, operationLog, result);
        } catch (Exception e) {
            log.warn("操作日志记录失败: {}", operationLog.action(), e);
        }
        return result;
    }

    private void writeLog(ProceedingJoinPoint joinPoint, OperationLog annotation, Object result) {
        StandardEvaluationContext context = new StandardEvaluationContext();
        MethodSignature signature = (MethodSignature) joinPoint.getSignature();
        String[] paramNames = signature.getParameterNames();
        Object[] args = joinPoint.getArgs();
        if (paramNames != null) {
            for (int i = 0; i < paramNames.length; i++) {
                context.setVariable(paramNames[i], args[i]);
                context.setVariable("p" + i, args[i]);
            }
        }
        context.setVariable("result", result);
        String targetName = eval(context, annotation.targetName());
        String detail = eval(context, annotation.detail());
        operationLogService.recordForCurrentUser(annotation.action(),
                annotation.targetType(),
                targetName.isBlank() ? annotation.targetType() : targetName,
                detail.isBlank() ? null : detail);
    }

    /** SpEL 求值（表达式为代码内置常量，无外部输入）；求值失败回退空串，不影响业务 */
    private String eval(StandardEvaluationContext context, String expression) {
        if (expression == null || expression.isBlank()) {
            return "";
        }
        try {
            Object value = new SpelExpressionParser().parseExpression(expression).getValue(context);
            return value == null ? "" : String.valueOf(value);
        } catch (Exception e) {
            log.warn("操作日志 SpEL 求值失败: {}", expression, e);
            return "";
        }
    }
}