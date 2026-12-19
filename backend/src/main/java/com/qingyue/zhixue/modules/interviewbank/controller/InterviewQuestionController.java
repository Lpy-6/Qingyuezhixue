package com.qingyue.zhixue.modules.interviewbank.controller;

import com.qingyue.zhixue.common.dto.StatusRequest;
import com.qingyue.zhixue.common.response.PageResult;
import com.qingyue.zhixue.common.response.R;
import com.qingyue.zhixue.modules.interviewbank.dto.InterviewBankModels;
import com.qingyue.zhixue.modules.interviewbank.service.InterviewBankImportService;
import com.qingyue.zhixue.modules.interviewbank.service.InterviewBankService;
import com.qingyue.zhixue.modules.system.annotation.OperationLog;
import com.qingyue.zhixue.modules.system.constant.OperationActions;
import com.qingyue.zhixue.modules.system.dto.BatchOperationResult;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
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
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;

/**
 * 面试题库（04 §5.7，A-I01~A-I11 + A-I15 + A-I16，前缀 /api/admin/v1）。
 * 权限：录入与 Markdown/Excel 导入走 interview_bank:upload；导出随 interview_bank:edit 校验。
 * 知识库检索测试（source_type=4）为 K5 预留，本期不提供。
 */
@Tag(name = "管理端面试题库")
@RestController
@RequestMapping("/api/admin/v1/interview-questions")
@RequiredArgsConstructor
public class InterviewQuestionController {

    private final InterviewBankService interviewBankService;
    private final InterviewBankImportService importService;

    @Operation(summary = "A-I01 面试题分页列表", description = "topic 与 unclassified 互斥；知识点筛选走共用树")
    @GetMapping
    @PreAuthorize("hasAuthority('interview_bank:view')")
    public R<PageResult<InterviewBankModels.ListItem>> page(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Long subjectId,
            @RequestParam(required = false) String topic,
            @RequestParam(required = false) Long knowledgeNodeId,
            @RequestParam(required = false) Integer difficulty,
            @RequestParam(required = false) Boolean unclassified,
            @RequestParam(required = false) Integer status,
            @RequestParam(required = false) Long page,
            @RequestParam(required = false) Long pageSize) {
        return R.ok(interviewBankService.page(keyword, subjectId, topic, knowledgeNodeId,
                difficulty, unclassified, status, page, pageSize));
    }

    @Operation(summary = "A-I02 面试题详情", description = "题干/参考答案/得分点/知识点/主题/来源/启停状态")
    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('interview_bank:view')")
    public R<InterviewBankModels.Detail> detail(@PathVariable Long id) {
        return R.ok(interviewBankService.detail(id));
    }

    @Operation(summary = "A-I03 手工录入", description = "status=1 启用；source_type=1；知识点 1–3 个同学科")
    @PostMapping
    @PreAuthorize("hasAuthority('interview_bank:upload')")
    public R<InterviewBankModels.Detail> create(@Valid @RequestBody InterviewBankModels.SaveRequest request) {
        return R.ok(interviewBankService.create(request));
    }

    @Operation(summary = "A-I04 编辑面试题", description = "主题可「未分类」清空；知识点覆盖式重建；乐观锁冲突 10004")
    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('interview_bank:edit')")
    public R<InterviewBankModels.Detail> update(@PathVariable Long id,
                                                @Valid @RequestBody InterviewBankModels.SaveRequest request) {
        return R.ok(interviewBankService.update(id, request));
    }

    @Operation(summary = "A-I05 启用/停用", description = "status 1|2；停用不参与抽题、不影响历史")
    @PutMapping("/{id}/status")
    @PreAuthorize("hasAuthority('interview_bank:edit')")
    public R<Void> updateStatus(@PathVariable Long id, @Valid @RequestBody StatusRequest request) {
        interviewBankService.updateStatus(id, request);
        return R.ok();
    }

    @Operation(summary = "A-I06 删除面试题", description = "逻辑删除；历史面试靠逐题快照不受影响")
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('interview_bank:delete')")
    public R<Void> delete(@PathVariable Long id) {
        interviewBankService.delete(id);
        return R.ok();
    }

    @Operation(summary = "A-I16 批量删除面试题", description = "逻辑删除；部分成功语义，不存在的逐条跳过；历史面试靠逐题快照不受影响")
    @PostMapping("/batch-delete")
    @PreAuthorize("hasAuthority('interview_bank:delete')")
    public R<BatchOperationResult> batchDelete(
            @Valid @RequestBody InterviewBankModels.BatchDeleteRequest request) {
        return R.ok(interviewBankService.batchDelete(request));
    }

    @Operation(summary = "A-I07 Markdown 导入预览", description = ".md 按 #~### 标题切题，≤500 道；返回前 3 道样例 + token")
    @PostMapping(value = "/import/markdown/preview", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAuthority('interview_bank:upload')")
    public R<InterviewBankModels.ImportPreviewResult> markdownPreview(
            @RequestParam("file") MultipartFile file) {
        return R.ok(importService.markdownPreview(file));
    }

    @Operation(summary = "A-I08 Markdown 导入确认", description = "统一指定方向/主题/难度/知识点/标签；source_type=2")
    @PostMapping("/import/markdown/confirm")
    @PreAuthorize("hasAuthority('interview_bank:upload')")
    public R<Integer> markdownConfirm(
            @Valid @RequestBody InterviewBankModels.MarkdownConfirmRequest request) {
        return R.ok(importService.markdownConfirm(request));
    }

    @Operation(summary = "A-I09 Excel 导入预览", description = "≤500 行逐行校验；行级错误 30005 + fileErrors")
    @PostMapping(value = "/import/excel/preview", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAuthority('interview_bank:upload')")
    public R<InterviewBankModels.ExcelPreviewResult> excelPreview(
            @RequestParam("file") MultipartFile file) {
        return R.ok(importService.excelPreview(file));
    }

    @Operation(summary = "A-I10 Excel 导入确认", description = "行级归类优先，确认参数兜底空缺；source_type=3；单事务")
    @PostMapping("/import/excel/confirm")
    @PreAuthorize("hasAuthority('interview_bank:upload')")
    public R<Integer> excelConfirm(@Valid @RequestBody InterviewBankModels.ExcelConfirmRequest request) {
        return R.ok(importService.excelConfirm(request));
    }

    @Operation(summary = "A-I11 导出 Excel", description = "筛选同 A-I01；同步流 ≤1 万行；导出动作进操作日志")
    @GetMapping("/export")
    @PreAuthorize("hasAuthority('interview_bank:edit')")
    @OperationLog(action = OperationActions.EXPORT, targetType = "interview_question",
            targetName = "'面试题库导出'")
    public void export(HttpServletResponse response,
                       @RequestParam(required = false) String keyword,
                       @RequestParam(required = false) Long subjectId,
                       @RequestParam(required = false) String topic,
                       @RequestParam(required = false) Long knowledgeNodeId,
                       @RequestParam(required = false) Integer difficulty,
                       @RequestParam(required = false) Boolean unclassified,
                       @RequestParam(required = false) Integer status) throws IOException {
        List<InterviewBankModels.ExportRow> rows = importService.buildExportRows(
                keyword, subjectId, topic, knowledgeNodeId, difficulty, unclassified, status);
        String stamp = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMddHHmmss"));
        String fileName = URLEncoder.encode("面试题库导出_" + stamp + ".xlsx", StandardCharsets.UTF_8);
        response.setContentType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        response.setHeader("Content-Disposition", "attachment; filename*=UTF-8''" + fileName);
        com.alibaba.excel.EasyExcel.write(response.getOutputStream(),
                InterviewBankModels.ExportRow.class).sheet("面试题").doWrite(rows);
    }

    @Operation(summary = "A-I15 全量主题下拉项", description = "含「未分类」；供录入/筛选下拉，不分页")
    @GetMapping("/topics/all")
    @PreAuthorize("hasAuthority('interview_bank:view')")
    public R<List<InterviewBankModels.TopicOption>> topicOptions() {
        return R.ok(interviewBankService.topicOptions());
    }
}
