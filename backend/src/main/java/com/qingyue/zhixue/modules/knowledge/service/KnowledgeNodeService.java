package com.qingyue.zhixue.modules.knowledge.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.qingyue.zhixue.common.dto.StatusRequest;
import com.qingyue.zhixue.common.enums.ErrorCode;
import com.qingyue.zhixue.common.exception.BizException;
import com.qingyue.zhixue.modules.knowledge.dto.KnowledgeModels;
import com.qingyue.zhixue.modules.knowledge.entity.KnowledgeNode;
import com.qingyue.zhixue.modules.knowledge.mapper.KnowledgeNodeMapper;
import com.qingyue.zhixue.modules.system.annotation.OperationLog;
import com.qingyue.zhixue.modules.system.constant.OperationActions;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * 知识点树管理（A-K01~A-K04，轻悦独有；A-K05 批量设知识点在 question 模块）。
 * 两级受控树、同学科同级同名唯一（30001，D3-11）；只停用不删除（结论 45）；
 * 规模超限（每学科 10–20 分类 / 每分类 5–15 知识点）只提示不拦截（结论 104）。
 */
@Service
@RequiredArgsConstructor
public class KnowledgeNodeService {

    /** 规模建议上限（结论 104：10–20 分类 / 5–15 知识点，超限仅提示） */
    private static final int CATEGORY_WARN_LIMIT = 20;
    private static final int NODE_WARN_LIMIT = 15;

    private final KnowledgeNodeMapper knowledgeNodeMapper;

    /** A-K01 两级树（扁平返回，前端组树）：节点计数供删除兜底提示与规模提示 */
    public List<KnowledgeModels.NodeView> list(Long subjectId) {
        List<KnowledgeNode> nodes = knowledgeNodeMapper.selectList(
                new LambdaQueryWrapper<KnowledgeNode>()
                        .eq(subjectId != null, KnowledgeNode::getSubjectId, subjectId)
                        .orderByAsc(KnowledgeNode::getSubjectId)
                        .orderByAsc(KnowledgeNode::getSortOrder)
                        .orderByAsc(KnowledgeNode::getId));
        Map<Long, Long> questionCounts = toCountMap(knowledgeNodeMapper.countQuestionReferences());
        Map<Long, Long> interviewCounts = toCountMap(knowledgeNodeMapper.countInterviewQuestionReferences());
        return nodes.stream().map(node -> {
            // 一级分类的计数 = 直接子节点聚合（题目只挂二级知识点）
            if (node.getParentId() == null) {
                long questionSum = nodes.stream()
                        .filter(child -> node.getId().equals(child.getParentId()))
                        .mapToLong(child -> questionCounts.getOrDefault(child.getId(), 0L)).sum();
                long interviewSum = nodes.stream()
                        .filter(child -> node.getId().equals(child.getParentId()))
                        .mapToLong(child -> interviewCounts.getOrDefault(child.getId(), 0L)).sum();
                return toView(node, questionSum, interviewSum);
            }
            return toView(node, questionCounts.getOrDefault(node.getId(), 0L),
                    interviewCounts.getOrDefault(node.getId(), 0L));
        }).toList();
    }

    /** A-K02 新增节点：同学科同级同名 → 30001；规模超限附 scaleWarning（只提示不拦截） */
    @Transactional
    @OperationLog(action = OperationActions.CREATE, targetType = "knowledge_node",
            targetName = "#result.node().name()")
    public KnowledgeModels.CreateResult create(KnowledgeModels.CreateRequest request) {
        requireSubjectExists(request.getSubjectId());
        String name = request.getName().trim();
        if (request.getParentId() != null) {
            KnowledgeNode parent = requireNode(request.getParentId());
            if (parent.getSubjectId() != request.getSubjectId().longValue()) {
                throw new BizException(ErrorCode.PARAM_INVALID, "知识点须挂在同学科的一级分类下");
            }
            if (parent.getParentId() != null) {
                throw new BizException(ErrorCode.PARAM_INVALID, "知识点树为严格两级，不支持更深层级");
            }
        }
        requireNameFree(request.getSubjectId(), request.getParentId(), name, null);

        KnowledgeNode node = new KnowledgeNode();
        node.setSubjectId(request.getSubjectId());
        node.setParentId(request.getParentId());
        node.setName(name);
        node.setSortOrder(request.getSortOrder() == null ? 0 : request.getSortOrder());
        node.setStatus(1);
        node.setCreatedAt(nowUtc());
        node.setUpdatedAt(nowUtc());
        knowledgeNodeMapper.insert(node);
        return new KnowledgeModels.CreateResult(toView(node, 0, 0), scaleWarningOf(request.getSubjectId()));
    }

    /** A-K03 编辑名称/排序（乐观锁冲突 10004；不提供删除接口，D4-11） */
    @Transactional
    @OperationLog(action = OperationActions.UPDATE, targetType = "knowledge_node",
            targetName = "#result.name()")
    public KnowledgeModels.NodeView update(Long id, KnowledgeModels.UpdateRequest request) {
        KnowledgeNode node = requireNode(id);
        checkClientVersion(request.getVersion(), node.getVersion());
        if (request.getName() != null && !request.getName().isBlank()) {
            String name = request.getName().trim();
            if (!name.equals(node.getName())) {
                requireNameFree(node.getSubjectId(), node.getParentId(), name, id);
            }
            node.setName(name);
        }
        if (request.getSortOrder() != null) {
            node.setSortOrder(request.getSortOrder());
        }
        node.setUpdatedAt(nowUtc());
        if (knowledgeNodeMapper.updateById(node) == 0) {
            throw new BizException(ErrorCode.CONFLICT);
        }
        return toView(knowledgeNodeMapper.selectById(id), 0, 0);
    }

    /** A-K04 启用/停用（停用不参与新录入，不影响历史，结论 9/45） */
    @Transactional
    @OperationLog(action = OperationActions.STATUS_CHANGE, targetType = "knowledge_node",
            targetName = "#result.name()", detail = "'状态：' + #request.status")
    public KnowledgeModels.NodeView updateStatus(Long id, StatusRequest request) {
        KnowledgeNode node = requireNode(id);
        if (request.getStatus() == null || (request.getStatus() != 0 && request.getStatus() != 1)) {
            throw new BizException(ErrorCode.PARAM_INVALID, "状态取值非法");
        }
        node.setStatus(request.getStatus());
        node.setUpdatedAt(nowUtc());
        if (knowledgeNodeMapper.updateById(node) == 0) {
            throw new BizException(ErrorCode.CONFLICT);
        }
        return toView(knowledgeNodeMapper.selectById(id), 0, 0);
    }

    // ==================== 内部方法 ====================

    private KnowledgeNode requireNode(Long id) {
        KnowledgeNode node = knowledgeNodeMapper.selectById(id);
        if (node == null) {
            throw new BizException(ErrorCode.NOT_FOUND, "知识点节点不存在");
        }
        return node;
    }

    /** 同学科同级同名唯一（D3-11；DB uk_knowledge_node 兜底，应用层预检给出明确信息） */
    private void requireNameFree(Long subjectId, Long parentId, String name, Long excludeId) {
        LambdaQueryWrapper<KnowledgeNode> wrapper = new LambdaQueryWrapper<KnowledgeNode>()
                .eq(KnowledgeNode::getSubjectId, subjectId)
                .eq(KnowledgeNode::getName, name);
        // parent_id 可空列：null 须用 IS NULL 匹配（eq null 生成的 "= NULL" 恒 false，预检会失效）
        if (parentId == null) {
            wrapper.isNull(KnowledgeNode::getParentId);
        } else {
            wrapper.eq(KnowledgeNode::getParentId, parentId);
        }
        if (excludeId != null) {
            wrapper.ne(KnowledgeNode::getId, excludeId);
        }
        if (knowledgeNodeMapper.selectCount(wrapper) > 0) {
            throw new BizException(ErrorCode.NAME_TAKEN, "同学科下同名节点已存在：" + name);
        }
    }

    /** 规模提示（结论 104：每学科 10–20 分类 / 每分类 5–15 知识点，只提示不拦截） */
    private String scaleWarningOf(Long subjectId) {
        List<KnowledgeNode> nodes = knowledgeNodeMapper.selectList(
                new LambdaQueryWrapper<KnowledgeNode>().eq(KnowledgeNode::getSubjectId, subjectId));
        long categories = nodes.stream().filter(n -> n.getParentId() == null).count();
        if (categories > CATEGORY_WARN_LIMIT) {
            return "该学科一级分类已达 " + categories + " 个（建议 10–20 个），请合理归并";
        }
        Map<Long, Long> byParent = nodes.stream()
                .filter(n -> n.getParentId() != null)
                .collect(Collectors.groupingBy(KnowledgeNode::getParentId, Collectors.counting()));
        long maxChildren = byParent.values().stream().mapToLong(Long::longValue).max().orElse(0);
        if (maxChildren > NODE_WARN_LIMIT) {
            return "存在分类下知识点超过 " + NODE_WARN_LIMIT + " 个（建议 5–15 个），请合理拆分";
        }
        return null;
    }

    private void requireSubjectExists(Long subjectId) {
        Long count = knowledgeNodeMapper.listSubjectNames().stream()
                .filter(row -> ((Number) row.get("id")).longValue() == subjectId).count();
        if (count == 0) {
            throw new BizException(ErrorCode.NOT_FOUND, "所选学科不存在");
        }
    }

    private KnowledgeModels.NodeView toView(KnowledgeNode node, long questionCount, long interviewCount) {
        return new KnowledgeModels.NodeView(node.getId(), node.getParentId(), node.getName(),
                node.getSortOrder(), node.getStatus(), node.getVersion(),
                questionCount, interviewCount);
    }

    private Map<Long, Long> toCountMap(List<Map<String, Object>> rows) {
        Map<Long, Long> map = new HashMap<>();
        for (Map<String, Object> row : rows) {
            map.put(((Number) row.get("nodeId")).longValue(), ((Number) row.get("cnt")).longValue());
        }
        return map;
    }

    private void checkClientVersion(Integer clientVersion, Integer currentVersion) {
        if (clientVersion != null && currentVersion != null && !clientVersion.equals(currentVersion)) {
            throw new BizException(ErrorCode.CONFLICT);
        }
    }

    private LocalDateTime nowUtc() {
        return LocalDateTime.now(ZoneOffset.UTC);
    }
}
