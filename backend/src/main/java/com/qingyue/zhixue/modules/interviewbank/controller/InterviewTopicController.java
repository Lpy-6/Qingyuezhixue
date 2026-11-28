package com.qingyue.zhixue.modules.interviewbank.controller;

import com.qingyue.zhixue.common.response.PageResult;
import com.qingyue.zhixue.common.response.R;
import com.qingyue.zhixue.modules.interviewbank.dto.InterviewBankModels;
import com.qingyue.zhixue.modules.interviewbank.service.InterviewBankService;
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

/**
 * 面试主题词表（04 §5.7 A-I12~A-I14，轻悦独有，结论 111，前缀 /api/admin/v1）。
 * 新增走 interview_bank:upload；编辑走 interview_bank:edit；删除被题目引用阻断 30007。
 */
@Tag(name = "管理端面试主题词表")
@RestController
@RequestMapping("/api/admin/v1/interview-topics")
@RequiredArgsConstructor
public class InterviewTopicController {

    private final InterviewBankService interviewBankService;

    @Operation(summary = "A-I12 词表分页", description = "含 0 题主题与各主题题目数")
    @GetMapping
    @PreAuthorize("hasAuthority('interview_bank:view')")
    public R<PageResult<InterviewBankModels.TopicItem>> page(
            @org.springframework.web.bind.annotation.RequestParam(required = false) Long page,
            @org.springframework.web.bind.annotation.RequestParam(required = false) Long pageSize) {
        return R.ok(interviewBankService.topicPage(page, pageSize));
    }

    @Operation(summary = "A-I13 词表新增", description = "名称唯一 30001")
    @PostMapping
    @PreAuthorize("hasAuthority('interview_bank:upload')")
    public R<InterviewBankModels.TopicItem> create(
            @Valid @RequestBody InterviewBankModels.TopicSaveRequest request) {
        return R.ok(interviewBankService.createTopic(request));
    }

    @Operation(summary = "A-I13 词表编辑", description = "改名同步迁移既有题目归类；乐观锁冲突 10004")
    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('interview_bank:edit')")
    public R<InterviewBankModels.TopicItem> update(@org.springframework.web.bind.annotation.PathVariable Long id,
                                                   @Valid @RequestBody InterviewBankModels.TopicSaveRequest request) {
        return R.ok(interviewBankService.updateTopic(id, request));
    }

    @Operation(summary = "A-I14 删除词表项", description = "下有题目引用阻断 30007（data 携带 questionCount）")
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('interview_bank:delete')")
    public R<Void> delete(@org.springframework.web.bind.annotation.PathVariable Long id) {
        interviewBankService.deleteTopic(id);
        return R.ok();
    }
}
