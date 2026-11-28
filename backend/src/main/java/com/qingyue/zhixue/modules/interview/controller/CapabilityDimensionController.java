package com.qingyue.zhixue.modules.interview.controller;

import com.qingyue.zhixue.common.dto.StatusRequest;
import com.qingyue.zhixue.common.response.R;
import com.qingyue.zhixue.modules.interview.dto.InterviewModels;
import com.qingyue.zhixue.modules.interview.service.CapabilityDimensionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * 维度字典管理（04 §5.10，A-DIM01~A-DIM04，轻悦独有，前缀 /api/admin/v1）。
 * 权限：dimension:view / edit（新增并入 edit，无删除接口，D4-11）。
 */
@Tag(name = "管理端维度字典管理")
@RestController
@RequestMapping("/api/admin/v1/capability-dimensions")
@RequiredArgsConstructor
public class CapabilityDimensionController {

    private final CapabilityDimensionService dimensionService;

    @Operation(summary = "A-DIM01 维度列表", description = "名称 / 说明 / 排序 / 启用状态 / 被模板引用数")
    @GetMapping
    @PreAuthorize("hasAuthority('dimension:view')")
    public R<List<InterviewModels.DimensionItem>> list() {
        return R.ok(dimensionService.list());
    }

    @Operation(summary = "A-DIM02 新增维度", description = "名称唯一 30001；权限随 dimension:edit 承载")
    @PostMapping
    @PreAuthorize("hasAuthority('dimension:edit')")
    public R<InterviewModels.DimensionItem> create(
            @Valid @RequestBody InterviewModels.DimensionSaveRequest request) {
        return R.ok(dimensionService.create(request));
    }

    @Operation(summary = "A-DIM03 编辑维度", description = "仅名称/说明/排序；不提供删除接口（D4-11）")
    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('dimension:edit')")
    public R<InterviewModels.DimensionItem> update(@PathVariable Long id,
                                                   @Valid @RequestBody InterviewModels.DimensionSaveRequest request) {
        return R.ok(dimensionService.update(id, request));
    }

    @Operation(summary = "A-DIM04 启用/停用", description = "停用不参与新模板，不影响历史报告快照")
    @PutMapping("/{id}/status")
    @PreAuthorize("hasAuthority('dimension:edit')")
    public R<InterviewModels.DimensionItem> updateStatus(@PathVariable Long id,
                                                         @Valid @RequestBody StatusRequest request) {
        return R.ok(dimensionService.updateStatus(id, request));
    }
}
