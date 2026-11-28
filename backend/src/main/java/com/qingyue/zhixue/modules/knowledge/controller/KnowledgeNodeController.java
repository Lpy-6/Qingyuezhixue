package com.qingyue.zhixue.modules.knowledge.controller;

import com.qingyue.zhixue.common.dto.StatusRequest;
import com.qingyue.zhixue.common.response.R;
import com.qingyue.zhixue.modules.knowledge.dto.KnowledgeModels;
import com.qingyue.zhixue.modules.knowledge.service.KnowledgeNodeService;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * 知识点树管理（04 §5.8，A-K01~A-K04，轻悦独有，前缀 /api/admin/v1）。
 * 权限：knowledge:view / add / edit / delete（删除预留不用，D4-11：不提供删除接口）。
 * A-K05 题目批量设知识点挂载在 question 模块（/questions/batch-knowledge）。
 */
@Tag(name = "管理端知识点树管理")
@RestController
@RequestMapping("/api/admin/v1/knowledge-nodes")
@RequiredArgsConstructor
public class KnowledgeNodeController {

    private final KnowledgeNodeService knowledgeNodeService;

    @Operation(summary = "A-K01 两级知识点树", description = "扁平返回（前端组树）；含刷题/面试题引用计数")
    @GetMapping
    @PreAuthorize("hasAuthority('knowledge:view')")
    public R<List<KnowledgeModels.NodeView>> list(@RequestParam(required = false) Long subjectId) {
        return R.ok(knowledgeNodeService.list(subjectId));
    }

    @Operation(summary = "A-K02 新增节点", description = "同学科同级同名 30001；规模超限只提示不拦截（scaleWarning）")
    @PostMapping
    @PreAuthorize("hasAuthority('knowledge:add')")
    public R<KnowledgeModels.CreateResult> create(@Valid @RequestBody KnowledgeModels.CreateRequest request) {
        return R.ok(knowledgeNodeService.create(request));
    }

    @Operation(summary = "A-K03 编辑节点", description = "仅名称/排序；不提供删除接口（D4-11）")
    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('knowledge:edit')")
    public R<KnowledgeModels.NodeView> update(@PathVariable Long id,
                                              @Valid @RequestBody KnowledgeModels.UpdateRequest request) {
        return R.ok(knowledgeNodeService.update(id, request));
    }

    @Operation(summary = "A-K04 启用/停用", description = "停用不参与新录入，不影响历史（结论 9/45）")
    @PutMapping("/{id}/status")
    @PreAuthorize("hasAuthority('knowledge:edit')")
    public R<KnowledgeModels.NodeView> updateStatus(@PathVariable Long id,
                                                    @Valid @RequestBody StatusRequest request) {
        return R.ok(knowledgeNodeService.updateStatus(id, request));
    }
}
