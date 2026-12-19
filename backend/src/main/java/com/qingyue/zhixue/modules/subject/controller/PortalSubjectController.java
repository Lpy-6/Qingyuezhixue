package com.qingyue.zhixue.modules.subject.controller;

import com.qingyue.zhixue.common.response.R;
import com.qingyue.zhixue.modules.subject.service.SubjectService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** 学员端题库浏览·学科列表（04 §4.3，P-B01，公开） */
@Tag(name = "学员端题库浏览")
@RestController
@RequestMapping("/api/portal/v1/subjects")
@RequiredArgsConstructor
public class PortalSubjectController {

    private final SubjectService subjectService;

    @Operation(summary = "P-B01 学科列表（公开）", description = "仅启用学科，按 sortOrder 升序，含启用阶段数")
    @GetMapping
    public R<List<SubjectService.SubjectBriefView>> list() {
        return R.ok(subjectService.portalList());
    }
}