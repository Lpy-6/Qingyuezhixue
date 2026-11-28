package com.qingyue.zhixue.modules.system.controller;

import com.qingyue.zhixue.common.response.PageResult;
import com.qingyue.zhixue.common.response.R;
import com.qingyue.zhixue.modules.system.constant.OperationActions;
import com.qingyue.zhixue.modules.system.dto.OperationLogView;
import com.qingyue.zhixue.modules.system.service.OperationLogService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.io.PrintWriter;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.List;

/**
 * 操作日志（04 §5.14，A-G01~A-G04，权限 system:log_view）。
 * 导出为 CSV（带 BOM）同步流 ≤1 万行；导出动作本身进日志（不经切面，系统级豁免避免自记录死循环）。
 */
@Tag(name = "管理端操作日志")
@RestController
@RequestMapping("/api/admin/v1/logs")
@RequiredArgsConstructor
public class OperationLogController {

    private static final DateTimeFormatter CSV_TIME_FORMAT =
            DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    private final OperationLogService operationLogService;

    @Operation(summary = "A-G01 日志列表", description = "keyword 模糊匹配用户/操作/目标；action 中文枚举；日期区间")
    @GetMapping
    @PreAuthorize("hasAuthority('system:log_view')")
    public R<PageResult<OperationLogView>> page(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) String action,
            @RequestParam(required = false) String startDate,
            @RequestParam(required = false) String endDate,
            @RequestParam(required = false) Long page,
            @RequestParam(required = false) Long pageSize) {
        return R.ok(operationLogService.page(keyword, action, startDate, endDate, page, pageSize));
    }

    @Operation(summary = "A-G03 导出日志 CSV", description = "带 BOM，同步流 ≤1 万行；导出动作本身进日志")
    @GetMapping("/export")
    @PreAuthorize("hasAuthority('system:log_view')")
    public void export(@RequestParam(required = false) String keyword,
                       @RequestParam(required = false) String action,
                       @RequestParam(required = false) String startDate,
                       @RequestParam(required = false) String endDate,
                       HttpServletResponse response) throws IOException {
        List<OperationLogView> logs =
                operationLogService.listForExport(keyword, action, startDate, endDate);
        response.setCharacterEncoding(StandardCharsets.UTF_8.name());
        response.setContentType("text/csv;charset=UTF-8");
        String fileName = "operation-log-"
                + LocalDateTime.now(ZoneOffset.UTC).format(DateTimeFormatter.ofPattern("yyyyMMddHHmmss"))
                + ".csv";
        response.setHeader("Content-Disposition", "attachment; filename=" + fileName);
        PrintWriter writer = response.getWriter();
        // UTF-8 BOM：保证 Excel 打开中文不乱码
        writer.write('\uFEFF');
        writer.println("时间,用户,操作,目标,IP,详情");
        for (OperationLogView log : logs) {
            writer.println(String.join(",",
                    csvCell(log.createdAt() == null ? "" : log.createdAt().format(CSV_TIME_FORMAT) + " UTC"),
                    csvCell(log.username()),
                    csvCell(log.action()),
                    csvCell(log.targetName()),
                    csvCell(log.ip()),
                    csvCell(log.detail())));
        }
        writer.flush();
        // 导出动作本身进日志（此时响应流已写完，日志不进 CSV 内容，避免自记录）
        operationLogService.recordForCurrentUser(OperationActions.EXPORT, "log", "操作日志",
                "导出 " + logs.size() + " 条日志（CSV）");
    }

    @Operation(summary = "A-G02 日志详情")
    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('system:log_view')")
    public R<OperationLogView> detail(@PathVariable Long id) {
        return R.ok(operationLogService.getById(id));
    }

    @Operation(summary = "A-G04 清空日志", description = "物理 DELETE，全站唯一例外；操作本身会留下一条记录")
    @DeleteMapping
    @PreAuthorize("hasAuthority('system:log_view')")
    public R<Void> clear() {
        operationLogService.clearAll();
        return R.ok();
    }

    /** CSV 单元格转义：逗号/引号/换行 */
    private String csvCell(String value) {
        String cell = value == null ? "" : value.replace("\"", "\"\"");
        if (cell.contains(",") || cell.contains("\"") || cell.contains("\n")) {
            return "\"" + cell + "\"";
        }
        return cell;
    }
}