package com.qingyue.zhixue.modules.student.controller;

import com.alibaba.excel.EasyExcel;
import com.qingyue.zhixue.common.dto.StatusRequest;
import com.qingyue.zhixue.common.response.PageResult;
import com.qingyue.zhixue.common.response.R;
import com.qingyue.zhixue.modules.student.dto.StudentModels;
import com.qingyue.zhixue.modules.student.service.StudentService;
import com.qingyue.zhixue.modules.system.dto.BatchIdsRequest;
import com.qingyue.zhixue.modules.system.dto.BatchOperationResult;
import com.qingyue.zhixue.modules.system.dto.BatchStatusRequest;
import com.qingyue.zhixue.modules.system.dto.ResetPasswordResult;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

/**
 * 学员管理（04 §5.11，A-U01~A-U09，前缀 /api/admin/v1）。
 * 权限：student:view（含导出 / student:edit（含禁用、重置密码）/ student:delete；
 * 禁用 / 重置密码后该学员全部令牌即时失效（结论 85）；删除为逻辑删除并解除身份关联（结论 117）。
 */
@Tag(name = "管理端学员管理")
@RestController
@RequestMapping("/api/admin/v1/students")
@RequiredArgsConstructor
public class StudentController {

    private final StudentService studentService;

    @Operation(summary = "A-U01 学员列表", description = "keyword 同时匹配昵称与手机号；手机号脱敏")
    @GetMapping
    @PreAuthorize("hasAuthority('student:view')")
    public R<PageResult<StudentModels.ListItem>> page(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Integer status,
            @RequestParam(required = false) Long page,
            @RequestParam(required = false) Long pageSize) {
        return R.ok(studentService.page(keyword, status, page, pageSize));
    }

    @Operation(summary = "A-U08 导出学员列表", description = "Excel 同步流，上限 1 万行；导出动作进操作日志")
    @GetMapping("/export")
    @PreAuthorize("hasAuthority('student:view')")
    public void export(HttpServletResponse response,
                       @RequestParam(required = false) String keyword,
                       @RequestParam(required = false) Integer status) throws IOException {
        List<StudentService.ExportRow> rows = studentService.buildExportRows(keyword, status);
        String stamp = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMddHHmmss"));
        String fileName = URLEncoder.encode("学员列表_" + stamp + ".xlsx", StandardCharsets.UTF_8);
        response.setContentType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        response.setHeader("Content-Disposition", "attachment; filename*=UTF-8''" + fileName);
        EasyExcel.write(response.getOutputStream(), StudentService.ExportRow.class)
                .sheet("学员").doWrite(rows);
    }

    @Operation(summary = "A-U03 批量启用/禁用", description = "二次确认；禁用后其已有会话即时失效")
    @PutMapping("/batch-status")
    @PreAuthorize("hasAuthority('student:edit')")
    public R<BatchOperationResult> batchStatus(@Valid @RequestBody BatchStatusRequest request) {
        return R.ok(studentService.batchStatus(request.getIds(), request.getStatus()));
    }

    @Operation(summary = "A-U05 批量删除", description = "逻辑删除 + 解除身份关联；逐条结果部分成功语义")
    @PostMapping("/batch-delete")
    @PreAuthorize("hasAuthority('student:delete')")
    public R<BatchOperationResult> batchDelete(@Valid @RequestBody BatchIdsRequest request) {
        return R.ok(studentService.batchDelete(request.getIds()));
    }

    @Operation(summary = "A-U02 启用/禁用", description = "status=1|0；禁用后该学员全部令牌即时失效")
    @PutMapping("/{id}/status")
    @PreAuthorize("hasAuthority('student:edit')")
    public R<Void> updateStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest request) {
        studentService.updateStatus(id, request.getStatus());
        return R.ok();
    }

    @Operation(summary = "A-U06 学员详情", description = "资料 + 学习统计 + 今日发起流水（配额事实来源）")
    @GetMapping("/{id}/detail")
    @PreAuthorize("hasAuthority('student:view')")
    public R<StudentModels.Detail> detail(@PathVariable Long id) {
        return R.ok(studentService.detail(id));
    }

    @Operation(summary = "A-U07 学员面试记录", description = "时间/方向/模板/难度/题数/综合分/评分模式/是否有报告")
    @GetMapping("/{id}/interviews")
    @PreAuthorize("hasAuthority('student:view')")
    public R<PageResult<StudentModels.InterviewItem>> interviews(
            @PathVariable Long id,
            @RequestParam(required = false) Long page,
            @RequestParam(required = false) Long pageSize) {
        return R.ok(studentService.interviews(id, page, pageSize));
    }

    @Operation(summary = "A-U09 重置密码", description = "服务端生成随机短密码，明文仅一次展示；会话即时失效")
    @PostMapping("/{id}/reset-password")
    @PreAuthorize("hasAuthority('student:edit')")
    public R<ResetPasswordResult> resetPassword(@PathVariable Long id) {
        StudentService.PasswordReset reset = studentService.resetPassword(id);
        return R.ok(new ResetPasswordResult(reset.newPassword()));
    }

    @Operation(summary = "A-U04 删除学员", description = "逻辑删除 + 解除身份关联；响应含练习数/面试场数")
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('student:delete')")
    public R<StudentModels.DeleteResult> delete(@PathVariable Long id) {
        StudentService.DeletedStudent deleted = studentService.delete(id);
        return R.ok(new StudentModels.DeleteResult(deleted.practiceCount(), deleted.interviewCount()));
    }
}
