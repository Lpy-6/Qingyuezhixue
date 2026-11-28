package com.qingyue.zhixue.modules.interview.controller;

import com.qingyue.zhixue.common.dto.StatusRequest;
import com.qingyue.zhixue.common.response.PageResult;
import com.qingyue.zhixue.common.response.R;
import com.qingyue.zhixue.modules.interview.dto.InterviewModels;
import com.qingyue.zhixue.modules.interview.service.InterviewTemplateService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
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

/**
 * 面试模板管理（04 §5.9，A-TP01~A-TP06，轻悦独有，前缀 /api/admin/v1）。
 * 权限：interview_template:view / add / edit / delete。
 */
@Tag(name = "管理端面试模板管理")
@RestController
@RequestMapping("/api/admin/v1/interview-templates")
@RequiredArgsConstructor
public class InterviewTemplateController {

    private final InterviewTemplateService templateService;

    @Operation(summary = "A-TP01 模板分页", description = "名称 / 关联学科 / 维度权重摘要 / 启用状态")
    @GetMapping
    @PreAuthorize("hasAuthority('interview_template:view')")
    public R<PageResult<InterviewModels.TemplateListItem>> page(
            @RequestParam(required = false) Long subjectId,
            @RequestParam(required = false) Long page,
            @RequestParam(required = false) Long pageSize) {
        return R.ok(templateService.page(subjectId, page, pageSize));
    }

    @Operation(summary = "A-TP02 模板详情", description = "基本信息 + 维度权重明细")
    @GetMapping("/{id}")
    @PreAuthorize("hasAuthority('interview_template:view')")
    public R<InterviewModels.TemplateDetail> detail(@PathVariable Long id) {
        return R.ok(templateService.detail(id));
    }

    @Operation(summary = "A-TP03 新增模板", description = "≥1 个维度（30014）；权重合计不限归一化；名称唯一 30001")
    @PostMapping
    @PreAuthorize("hasAuthority('interview_template:add')")
    public R<InterviewModels.TemplateDetail> create(
            @Valid @RequestBody InterviewModels.TemplateSaveRequest request) {
        return R.ok(templateService.create(request));
    }

    @Operation(summary = "A-TP04 编辑模板", description = "全量覆盖 dimensions；历史报告靠维度快照不受影响")
    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('interview_template:edit')")
    public R<InterviewModels.TemplateDetail> update(@PathVariable Long id,
                                                    @Valid @RequestBody InterviewModels.TemplateSaveRequest request) {
        return R.ok(templateService.update(id, request));
    }

    @Operation(summary = "A-TP05 启用/停用", description = "仅 1 套启用时学员端配置页自动选中")
    @PutMapping("/{id}/status")
    @PreAuthorize("hasAuthority('interview_template:edit')")
    public R<InterviewModels.TemplateDetail> updateStatus(@PathVariable Long id,
                                                          @Valid @RequestBody StatusRequest request) {
        return R.ok(templateService.updateStatus(id, request));
    }

    @Operation(summary = "A-TP06 删除模板", description = "被面试发起流水引用阻断 30007（data 携带 launchCount）")
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('interview_template:delete')")
    public R<Void> delete(@PathVariable Long id) {
        templateService.delete(id);
        return R.ok();
    }
}
