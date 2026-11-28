package com.qingyue.zhixue.modules.question.controller;

import com.alibaba.excel.EasyExcel;
import com.qingyue.zhixue.common.response.PageResult;
import com.qingyue.zhixue.common.response.R;
import com.qingyue.zhixue.modules.question.dto.QuestionImportModels;
import com.qingyue.zhixue.modules.question.dto.QuestionOperationRequests;
import com.qingyue.zhixue.modules.question.dto.QuestionSaveRequest;
import com.qingyue.zhixue.modules.question.dto.QuestionViews;
import com.qingyue.zhixue.modules.question.service.QuestionService;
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
 * 题库管理（04 §5.6，A-Q01~A-Q15 + A-K05，前缀 /api/admin/v1）。
 * 权限：question:view / add / edit / delete / import / export / audit。
 * 五状态流转见 04 附录 D；删除被作答阻断 30007；导入导出为两段式/同步流。
 */
@Tag(name = "管理端题库管理")
@RestController
@RequestMapping("/api/admin/v1/questions")
@RequiredArgsConstructor
public class QuestionController {

    private final QuestionService questionService;

    @Operation(summary = "A-Q01 统计卡", description = "总数 / 已上架 / 待审核 / 四题型")
    @GetMapping("/stats")
    @PreAuthorize("hasAuthority('question:view')")
    public R<QuestionViews.StatsView> stats() {
        return R.ok(questionService.stats());
    }

    @Operation(summary = "A-Q02 分页列表", description = "keyword 题干模糊；阶段下拉按学科分组由前端组织")
    @GetMapping
    @PreAuthorize("hasAuthority('question:view')")
    public R<PageResult<QuestionViews.ListItem>> page(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Long subjectId,
            @RequestParam(required = false) Long stageId,
            @RequestParam(required = false) Integer type,
            @RequestParam(required = false) Integer difficulty,
            @RequestParam(required = false) Integer status,
            @RequestParam(required = false) Long page,
            @RequestParam(required = false) Long pageSize) {
        return R.ok(questionService.page(keyword, subjectId, stageId, type, difficulty, status,
                page, pageSize));
    }

    @Operation(summary = "A-Q03 题目详情", description = "题干/选项/答案/解析/知识点/驳回原因 + 答题统计（分子分母）")
    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('question:view')")
    public R<QuestionViews.Detail> detail(@PathVariable Long id) {
        return R.ok(questionService.detail(id));
    }

    @Operation(summary = "A-Q04 新增题目", description = "初始状态=3 待审核；简答须带得分点 ≥2；知识点 1–3 个同学科")
    @PostMapping
    @PreAuthorize("hasAuthority('question:add')")
    public R<QuestionViews.Detail> create(@Valid @RequestBody QuestionSaveRequest request) {
        return R.ok(questionService.create(request));
    }

    @Operation(summary = "A-Q05 编辑题目", description = "状态保持原状态；选项/知识点覆盖式重建；乐观锁冲突 10004")
    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('question:edit')")
    public R<QuestionViews.Detail> update(@PathVariable Long id,
                                          @Valid @RequestBody QuestionSaveRequest request) {
        return R.ok(questionService.update(id, request));
    }

    @Operation(summary = "A-Q06 删除题目", description = "被作答过阻断 30007（改用下架，结论 101）")
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('question:delete')")
    public R<Void> delete(@PathVariable Long id) {
        questionService.delete(id);
        return R.ok();
    }

    @Operation(summary = "A-Q07 审核", description = "通过→已上架（清驳回原因）；不通过→已驳回（原因必填）")
    @PostMapping("/{id}/audit")
    @PreAuthorize("hasAuthority('question:audit')")
    public R<Void> audit(@PathVariable Long id,
                         @Valid @RequestBody QuestionOperationRequests.AuditRequest request) {
        questionService.audit(id, request);
        return R.ok();
    }

    @Operation(summary = "A-Q08 上架/下架", description = "action=on|off；已下架→重新上架→待审核；非法流转 30006")
    @PutMapping("/{id}/status")
    @PreAuthorize("hasAuthority('question:edit')")
    public R<Void> statusAction(@PathVariable Long id,
                                @Valid @RequestBody QuestionOperationRequests.StatusActionRequest request) {
        questionService.statusAction(id, request);
        return R.ok();
    }

    @Operation(summary = "A-Q09 重新提交", description = "已驳回 → 待审核（清驳回原因）")
    @PostMapping("/{id}/resubmit")
    @PreAuthorize("hasAuthority('question:edit')")
    public R<Void> resubmit(@PathVariable Long id) {
        questionService.resubmit(id);
        return R.ok();
    }

    @Operation(summary = "A-Q10 批量上架/下架", description = "全量校验，任一非法流转 → 30006 整体不执行")
    @PostMapping("/batch-status")
    @PreAuthorize("hasAuthority('question:edit')")
    public R<Void> batchStatus(@Valid @RequestBody QuestionOperationRequests.BatchStatusRequest request) {
        questionService.batchStatus(request);
        return R.ok();
    }

    @Operation(summary = "A-Q11 批量删除", description = "部分成功语义（被作答的逐条失败）")
    @PostMapping("/batch-delete")
    @PreAuthorize("hasAuthority('question:delete')")
    public R<BatchOperationResult> batchDelete(
            @Valid @RequestBody QuestionOperationRequests.BatchDeleteRequest request) {
        return R.ok(questionService.batchDelete(request));
    }

    @Operation(summary = "A-Q12 Excel 导入预览", description = "≤500 行逐行校验；简答题请页面录入；返回 30 分钟预览 token")
    @PostMapping(value = "/import/preview", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAuthority('question:import')")
    public R<QuestionImportModels.PreviewResult> importPreview(@RequestParam("file") MultipartFile file) {
        return R.ok(questionService.importPreview(file));
    }

    @Operation(summary = "A-Q13 Excel 导入确认", description = "凭 previewToken 单事务全量成功或回滚；入库状态=待审核")
    @PostMapping("/import/confirm")
    @PreAuthorize("hasAuthority('question:import')")
    public R<Integer> importConfirm(
            @Valid @RequestBody QuestionOperationRequests.ImportConfirmRequest request) {
        return R.ok(questionService.importConfirm(request.getPreviewToken()));
    }

    @Operation(summary = "A-Q14 下载导入模板", description = "xlsx，含表头与示例行")
    @GetMapping("/import/template")
    @PreAuthorize("hasAuthority('question:import')")
    public void template(HttpServletResponse response) throws IOException {
        String fileName = URLEncoder.encode("题库导入模板.xlsx", StandardCharsets.UTF_8);
        response.setContentType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        response.setHeader("Content-Disposition", "attachment; filename*=UTF-8''" + fileName);
        EasyExcel.write(response.getOutputStream(), QuestionImportModels.ExcelRow.class)
                .sheet("题目导入").doWrite(questionService.templateRows());
    }

    @Operation(summary = "A-Q15 按筛选导出 Excel", description = "同步下载流，上限 1 万行；导出动作进操作日志")
    @GetMapping("/export")
    @PreAuthorize("hasAuthority('question:export')")
    @OperationLog(action = OperationActions.EXPORT, targetType = "question",
            targetName = "'题库导出'")
    public void export(HttpServletResponse response,
                       @RequestParam(required = false) String keyword,
                       @RequestParam(required = false) Long subjectId,
                       @RequestParam(required = false) Long stageId,
                       @RequestParam(required = false) Integer type,
                       @RequestParam(required = false) Integer difficulty,
                       @RequestParam(required = false) Integer status) throws IOException {
        List<QuestionService.ExportRow> rows = questionService.buildExportRows(
                keyword, subjectId, stageId, type, difficulty, status);
        String stamp = LocalDateTime.now().format(DateTimeFormatter.ofPattern("yyyyMMddHHmmss"));
        String fileName = URLEncoder.encode("题库导出_" + stamp + ".xlsx", StandardCharsets.UTF_8);
        response.setContentType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        response.setHeader("Content-Disposition", "attachment; filename*=UTF-8''" + fileName);
        EasyExcel.write(response.getOutputStream(), QuestionService.ExportRow.class)
                .sheet("题目").doWrite(rows);
    }

    @Operation(summary = "A-K05 题目批量设知识点", description = "覆盖式重建每题关联；知识点 1–3 个、同学科启用")
    @PostMapping("/batch-knowledge")
    @PreAuthorize("hasAuthority('knowledge:edit')")
    public R<Void> batchKnowledge(
            @Valid @RequestBody QuestionOperationRequests.BatchKnowledgeRequest request) {
        questionService.batchKnowledge(request);
        return R.ok();
    }
}
