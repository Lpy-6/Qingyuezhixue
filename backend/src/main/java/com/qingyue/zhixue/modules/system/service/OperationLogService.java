package com.qingyue.zhixue.modules.system.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.qingyue.zhixue.common.constant.AppConstants;
import com.qingyue.zhixue.common.enums.ErrorCode;
import com.qingyue.zhixue.common.exception.BizException;
import com.qingyue.zhixue.common.response.PageResult;
import com.qingyue.zhixue.common.util.IpUtils;
import com.qingyue.zhixue.common.util.PageUtils;
import com.qingyue.zhixue.modules.system.constant.OperationActions;
import com.qingyue.zhixue.modules.system.dto.OperationLogView;
import com.qingyue.zhixue.modules.system.entity.AdminUser;
import com.qingyue.zhixue.modules.system.entity.OperationLog;
import com.qingyue.zhixue.modules.system.mapper.AdminUserMapper;
import com.qingyue.zhixue.modules.system.mapper.OperationLogMapper;
import com.qingyue.zhixue.security.CurrentUserContext;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.ZonedDateTime;
import java.time.format.DateTimeParseException;
import java.util.List;

/**
 * 操作日志（A-G01~A-G04）：
 * 记录（切面与 auth 模块手动写入）、筛选查询、详情、清空（全站唯一物理删除例外）。
 * 列表/导出共用一套筛选条件；导出同步流上限 1 万行。
 */
@Service
@RequiredArgsConstructor
public class OperationLogService {

    private final OperationLogMapper operationLogMapper;
    private final AdminUserMapper adminUserMapper;

    /** 写入一条日志（UTC 存储；IP 由当前请求上下文解析） */
    public void record(Long userId, String username, String action,
                       String targetType, String targetName, String detail) {
        OperationLog log = new OperationLog();
        log.setUserId(userId == null ? 0L : userId);
        log.setUsername(username == null ? "-" : username);
        log.setAction(action);
        log.setTargetType(targetType);
        log.setTargetName(targetName == null || targetName.isBlank() ? targetType : targetName);
        log.setDetail(detail);
        log.setIp(IpUtils.clientIp());
        log.setCreatedAt(LocalDateTime.now(ZoneOffset.UTC));
        operationLogMapper.insert(log);
    }

    /** 以当前登录人身份记录（操作人快照实时查库，IP 由请求上下文解析） */
    public void recordForCurrentUser(String action, String targetType, String targetName, String detail) {
        Long userId = CurrentUserContext.getUserId();
        String username = null;
        if (userId != null) {
            AdminUser user = adminUserMapper.selectById(userId);
            username = user == null ? null : user.getUsername();
        }
        record(userId, username, action, targetType, targetName, detail);
    }

    public PageResult<OperationLogView> page(String keyword, String action,
                                             String startDate, String endDate,
                                             Long page, Long pageSize) {
        Page<OperationLog> mpPage = operationLogMapper.selectPage(
                PageUtils.toPage(page, pageSize), buildQuery(keyword, action, startDate, endDate));
        return PageUtils.toResult(mpPage, this::toView);
    }

    public OperationLogView getById(Long id) {
        OperationLog log = operationLogMapper.selectById(id);
        if (log == null) {
            throw new BizException(ErrorCode.NOT_FOUND);
        }
        return toView(log);
    }

    /** 用户详情页「最近操作」（A-M08，按操作人查） */
    public PageResult<OperationLogView> pageByUser(Long userId, Long page, Long pageSize) {
        Page<OperationLog> mpPage = operationLogMapper.selectPage(
                PageUtils.toPage(page, pageSize),
                new LambdaQueryWrapper<OperationLog>()
                        .eq(OperationLog::getUserId, userId)
                        .orderByDesc(OperationLog::getCreatedAt));
        return PageUtils.toResult(mpPage, this::toView);
    }

    /** 导出数据集（同步流 ≤1 万行，A-G03） */
    public List<OperationLogView> listForExport(String keyword, String action,
                                                String startDate, String endDate) {
        Page<OperationLog> mpPage = operationLogMapper.selectPage(
                PageUtils.toPage(1L, (long) AppConstants.MAX_EXPORT_ROWS),
                buildQuery(keyword, action, startDate, endDate));
        return mpPage.getRecords().stream().map(this::toView).toList();
    }

    /** 清空日志：物理 DELETE，全站唯一例外（结论 118）；先清空再落清空记录（留下的唯一一条） */
    public void clearAll() {
        operationLogMapper.delete(null);
        recordForCurrentUser(OperationActions.CLEAR, "log", "操作日志", "清空全部操作日志（物理删除）");
    }

    private LambdaQueryWrapper<OperationLog> buildQuery(String keyword, String action,
                                                        String startDate, String endDate) {
        if (action != null && !action.isBlank() && !OperationActions.ALL.contains(action)) {
            throw new BizException(ErrorCode.PARAM_INVALID,
                    "操作类型筛选值非法：" + action);
        }
        LambdaQueryWrapper<OperationLog> wrapper = new LambdaQueryWrapper<>();
        if (keyword != null && !keyword.isBlank()) {
            String kw = keyword.trim();
            wrapper.and(w -> w.like(OperationLog::getUsername, kw)
                    .or().like(OperationLog::getAction, kw)
                    .or().like(OperationLog::getTargetName, kw));
        }
        if (action != null && !action.isBlank()) {
            wrapper.eq(OperationLog::getAction, action);
        }
        applyDateRange(wrapper, startDate, endDate);
        wrapper.orderByDesc(OperationLog::getCreatedAt);
        return wrapper;
    }

    /** 日期区间按 Asia/Shanghai 日界换算 UTC 存储（database-rules 3.5） */
    private void applyDateRange(LambdaQueryWrapper<OperationLog> wrapper, String startDate, String endDate) {
        try {
            if (startDate != null && !startDate.isBlank()) {
                LocalDateTime start = LocalDate.parse(startDate).atStartOfDay(ZoneOffset.ofHours(8))
                        .withZoneSameInstant(ZoneOffset.UTC).toLocalDateTime();
                wrapper.ge(OperationLog::getCreatedAt, start);
            }
            if (endDate != null && !endDate.isBlank()) {
                ZonedDateTime end = LocalDate.parse(endDate).plusDays(1)
                        .atStartOfDay(ZoneOffset.ofHours(8));
                wrapper.lt(OperationLog::getCreatedAt,
                        end.withZoneSameInstant(ZoneOffset.UTC).toLocalDateTime());
            }
        } catch (DateTimeParseException e) {
            throw new BizException(ErrorCode.PARAM_INVALID, "日期格式应为 yyyy-MM-dd");
        }
    }

    private OperationLogView toView(OperationLog log) {
        return new OperationLogView(log.getId(), log.getUserId(), log.getUsername(), log.getAction(),
                log.getTargetType(), log.getTargetName(), log.getDetail(), log.getIp(), log.getCreatedAt());
    }
}