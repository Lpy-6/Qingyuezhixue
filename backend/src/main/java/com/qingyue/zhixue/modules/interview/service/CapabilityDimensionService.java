package com.qingyue.zhixue.modules.interview.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.qingyue.zhixue.common.dto.StatusRequest;
import com.qingyue.zhixue.common.enums.ErrorCode;
import com.qingyue.zhixue.common.exception.BizException;
import com.qingyue.zhixue.modules.interview.dto.InterviewModels;
import com.qingyue.zhixue.modules.interview.entity.CapabilityDimension;
import com.qingyue.zhixue.modules.interview.mapper.CapabilityDimensionMapper;
import com.qingyue.zhixue.modules.interview.mapper.InterviewTemplateDimensionMapper;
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

/**
 * 能力维度字典管理（A-DIM01~A-DIM04，轻悦独有；权限码在控制器层校验）。
 * 默认 6 个（结论 83）；只停用不删除（不提供删除接口，D4-11；30013 兜底）；
 * 报告存维度快照，字典变更不回写历史（结论 31）。
 */
@Service
@RequiredArgsConstructor
public class CapabilityDimensionService {

    private final CapabilityDimensionMapper capabilityDimensionMapper;
    private final InterviewTemplateDimensionMapper templateDimensionMapper;

    /** A-DIM01 维度列表：名称 / 说明 / 排序 / 启用状态 / 被模板引用数 */
    public List<InterviewModels.DimensionItem> list() {
        List<CapabilityDimension> dimensions = capabilityDimensionMapper.selectList(
                new LambdaQueryWrapper<CapabilityDimension>()
                        .orderByAsc(CapabilityDimension::getSortOrder)
                        .orderByAsc(CapabilityDimension::getId));
        Map<Long, Long> templateCounts = new HashMap<>();
        for (Map<String, Object> row : capabilityDimensionMapper.countTemplateReferences()) {
            templateCounts.put(((Number) row.get("dimensionId")).longValue(),
                    ((Number) row.get("cnt")).longValue());
        }
        return dimensions.stream().map(dimension -> new InterviewModels.DimensionItem(
                dimension.getId(), dimension.getName(), dimension.getDescription(),
                dimension.getSortOrder(), dimension.getStatus(), dimension.getVersion(),
                templateCounts.getOrDefault(dimension.getId(), 0L))).toList();
    }

    /** A-DIM02 新增维度：名称唯一 → 30001（权限随 dimension:edit 承载） */
    @Transactional
    @OperationLog(action = OperationActions.CREATE, targetType = "capability_dimension",
            targetName = "#result.name()")
    public InterviewModels.DimensionItem create(InterviewModels.DimensionSaveRequest request) {
        String name = request.getName().trim();
        requireNameFree(name, null);
        CapabilityDimension dimension = new CapabilityDimension();
        dimension.setName(name);
        dimension.setDescription(blankToNull(request.getDescription()));
        dimension.setSortOrder(request.getSortOrder() == null ? 0 : request.getSortOrder());
        dimension.setStatus(1);
        dimension.setCreatedAt(nowUtc());
        dimension.setUpdatedAt(nowUtc());
        capabilityDimensionMapper.insert(dimension);
        return toItem(dimension, 0);
    }

    /** A-DIM03 编辑名称/说明/排序（不提供删除接口，D4-11；乐观锁冲突 10004） */
    @Transactional
    @OperationLog(action = OperationActions.UPDATE, targetType = "capability_dimension",
            targetName = "#result.name()")
    public InterviewModels.DimensionItem update(Long id, InterviewModels.DimensionSaveRequest request) {
        CapabilityDimension dimension = requireDimension(id);
        requireClientVersion(request.getVersion(), dimension.getVersion());
        String name = request.getName().trim();
        if (!name.equals(dimension.getName())) {
            requireNameFree(name, id);
        }
        dimension.setName(name);
        dimension.setDescription(blankToNull(request.getDescription()));
        if (request.getSortOrder() != null) {
            dimension.setSortOrder(request.getSortOrder());
        }
        dimension.setUpdatedAt(nowUtc());
        if (capabilityDimensionMapper.updateById(dimension) == 0) {
            throw new BizException(ErrorCode.CONFLICT);
        }
        return toItem(capabilityDimensionMapper.selectById(id),
                templateDimensionMapper.countByDimensionId(id));
    }

    /** A-DIM04 启用/停用（停用不参与新模板，不影响历史报告快照） */
    @Transactional
    @OperationLog(action = OperationActions.STATUS_CHANGE, targetType = "capability_dimension",
            targetName = "#result.name()", detail = "'状态：' + #request.status")
    public InterviewModels.DimensionItem updateStatus(Long id, StatusRequest request) {
        CapabilityDimension dimension = requireDimension(id);
        if (request.getStatus() == null || (request.getStatus() != 0 && request.getStatus() != 1)) {
            throw new BizException(ErrorCode.PARAM_INVALID, "状态取值非法");
        }
        dimension.setStatus(request.getStatus());
        dimension.setUpdatedAt(nowUtc());
        if (capabilityDimensionMapper.updateById(dimension) == 0) {
            throw new BizException(ErrorCode.CONFLICT);
        }
        return toItem(capabilityDimensionMapper.selectById(id),
                templateDimensionMapper.countByDimensionId(id));
    }

    // ==================== 内部方法 ====================

    private CapabilityDimension requireDimension(Long id) {
        CapabilityDimension dimension = capabilityDimensionMapper.selectById(id);
        if (dimension == null) {
            throw new BizException(ErrorCode.NOT_FOUND, "维度不存在");
        }
        return dimension;
    }

    private void requireNameFree(String name, Long excludeId) {
        LambdaQueryWrapper<CapabilityDimension> wrapper = new LambdaQueryWrapper<CapabilityDimension>()
                .eq(CapabilityDimension::getName, name);
        if (excludeId != null) {
            wrapper.ne(CapabilityDimension::getId, excludeId);
        }
        if (capabilityDimensionMapper.selectCount(wrapper) > 0) {
            throw new BizException(ErrorCode.NAME_TAKEN, "维度名称已存在：" + name);
        }
    }

    private InterviewModels.DimensionItem toItem(CapabilityDimension dimension, long templateCount) {
        return new InterviewModels.DimensionItem(dimension.getId(), dimension.getName(),
                dimension.getDescription(), dimension.getSortOrder(), dimension.getStatus(),
                dimension.getVersion(), templateCount);
    }

    private void requireClientVersion(Integer clientVersion, Integer currentVersion) {
        if (clientVersion != null && currentVersion != null && !clientVersion.equals(currentVersion)) {
            throw new BizException(ErrorCode.CONFLICT);
        }
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private LocalDateTime nowUtc() {
        return LocalDateTime.now(ZoneOffset.UTC);
    }
}
