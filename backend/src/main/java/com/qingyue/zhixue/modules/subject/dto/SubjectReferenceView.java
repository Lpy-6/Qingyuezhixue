package com.qingyue.zhixue.modules.subject.dto;

/** 学科删除阻断时的引用计数（A-S06，30007 响应 data，供前端三态提示） */
public record SubjectReferenceView(
        long stageCount,
        long questionCount,
        long courseCount,
        long routeCount,
        long knowledgeNodeCount,
        long interviewQuestionCount,
        long templateCount,
        long launchCount
) {
}
