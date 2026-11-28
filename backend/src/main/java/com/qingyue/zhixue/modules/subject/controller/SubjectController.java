package com.qingyue.zhixue.modules.subject.controller;

import com.qingyue.zhixue.common.dto.StatusRequest;
import com.qingyue.zhixue.common.response.R;
import com.qingyue.zhixue.modules.subject.dto.SortDirectionRequest;
import com.qingyue.zhixue.modules.subject.dto.StageItemView;
import com.qingyue.zhixue.modules.subject.dto.StageSaveRequest;
import com.qingyue.zhixue.modules.subject.dto.SubjectSaveRequest;
import com.qingyue.zhixue.modules.subject.dto.SubjectStatsView;
import com.qingyue.zhixue.modules.subject.dto.SubjectView;
import com.qingyue.zhixue.modules.subject.service.SubjectService;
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
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * 学科管理（04 §5.3，A-S01~A-S11，前缀 /api/admin/v1）。
 * 权限：subject:view / add / edit / delete；阶段随学科权限点。
 * 删除被引用阻断 30007，响应 data 携带引用计数供三态提示（10.4）。
 */
@Tag(name = "管理端学科管理")
@RestController
@RequestMapping("/api/admin/v1/subjects")
@RequiredArgsConstructor
public class SubjectController {

    private final SubjectService subjectService;

    @Operation(summary = "A-S01 学科统计卡", description = "总学科数 / 有阶段的学科 / 阶段总数 / 题目总数")
    @GetMapping("/stats")
    @PreAuthorize("hasAuthority('subject:view')")
    public R<SubjectStatsView> stats() {
        return R.ok(subjectService.stats());
    }

    @Operation(summary = "A-S02 学科卡片列表", description = "含课程/路线/题目计数与阶段列表（含状态）")
    @GetMapping
    @PreAuthorize("hasAuthority('subject:view')")
    public R<List<SubjectView>> list() {
        return R.ok(subjectService.list());
    }

    @Operation(summary = "A-S03 新增学科", description = "名称唯一（30001）")
    @PostMapping
    @PreAuthorize("hasAuthority('subject:add')")
    public R<SubjectView> create(@Valid @RequestBody SubjectSaveRequest request) {
        return R.ok(subjectService.create(request));
    }

    @Operation(summary = "A-S04 编辑学科", description = "含状态；乐观锁冲突 10004")
    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('subject:edit')")
    public R<SubjectView> update(@PathVariable Long id, @Valid @RequestBody SubjectSaveRequest request) {
        return R.ok(subjectService.update(id, request));
    }

    @Operation(summary = "A-S05 学科上移/下移", description = "交换相邻 sort_order")
    @PutMapping("/sort")
    @PreAuthorize("hasAuthority('subject:edit')")
    public R<Void> sort(@Valid @RequestBody SortDirectionRequest request) {
        subjectService.sort(request.getId(), request);
        return R.ok();
    }

    @Operation(summary = "A-S06 删除学科", description = "任一引用阻断 30007，data 携带各类引用计数")
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('subject:delete')")
    public R<Void> delete(@PathVariable Long id) {
        subjectService.delete(id);
        return R.ok();
    }

    @Operation(summary = "A-S07 新增阶段", description = "学科内同名 30001")
    @PostMapping("/{subjectId}/stages")
    @PreAuthorize("hasAuthority('subject:add')")
    public R<StageItemView> createStage(@PathVariable Long subjectId,
                                        @Valid @RequestBody StageSaveRequest request) {
        return R.ok(subjectService.createStage(subjectId, request));
    }

    @Operation(summary = "A-S08 编辑阶段", description = "含状态；乐观锁冲突 10004")
    @PutMapping("/{subjectId}/stages/{id}")
    @PreAuthorize("hasAuthority('subject:edit')")
    public R<StageItemView> updateStage(@PathVariable Long subjectId, @PathVariable Long id,
                                        @Valid @RequestBody StageSaveRequest request) {
        return R.ok(subjectService.updateStage(subjectId, id, request));
    }

    @Operation(summary = "A-S09 阶段上移/下移", description = "学科内交换相邻 sort_order")
    @PutMapping("/{subjectId}/stages/sort")
    @PreAuthorize("hasAuthority('subject:edit')")
    public R<Void> sortStage(@PathVariable Long subjectId, @Valid @RequestBody SortDirectionRequest request) {
        subjectService.sortStage(subjectId, request);
        return R.ok();
    }

    @Operation(summary = "A-S10 阶段启用/禁用", description = "禁用只影响学员端可见性，不改历史作答")
    @PutMapping("/{subjectId}/stages/{id}/status")
    @PreAuthorize("hasAuthority('subject:edit')")
    public R<StageItemView> updateStageStatus(@PathVariable Long subjectId, @PathVariable Long id,
                                              @Valid @RequestBody StatusRequest request) {
        return R.ok(subjectService.updateStageStatus(subjectId, id, request));
    }

    @Operation(summary = "A-S11 删除阶段", description = "有关联题目阻断 30007，data 携带 questionCount")
    @DeleteMapping("/{subjectId}/stages/{id}")
    @PreAuthorize("hasAuthority('subject:delete')")
    public R<Void> deleteStage(@PathVariable Long subjectId, @PathVariable Long id) {
        subjectService.deleteStage(subjectId, id);
        return R.ok();
    }
}
