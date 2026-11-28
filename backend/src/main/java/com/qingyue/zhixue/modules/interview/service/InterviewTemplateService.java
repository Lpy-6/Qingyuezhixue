package com.qingyue.zhixue.modules.interview.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.qingyue.zhixue.common.dto.StatusRequest;
import com.qingyue.zhixue.common.enums.ErrorCode;
import com.qingyue.zhixue.common.exception.BizException;
import com.qingyue.zhixue.common.response.PageResult;
import com.qingyue.zhixue.common.util.PageUtils;
import com.qingyue.zhixue.modules.interview.dto.InterviewModels;
import com.qingyue.zhixue.modules.interview.entity.InterviewTemplate;
import com.qingyue.zhixue.modules.interview.entity.InterviewTemplateDimension;
import com.qingyue.zhixue.modules.interview.mapper.CapabilityDimensionMapper;
import com.qingyue.zhixue.modules.interview.mapper.InterviewTemplateDimensionMapper;
import com.qingyue.zhixue.modules.interview.mapper.InterviewTemplateMapper;
import com.qingyue.zhixue.modules.system.annotation.OperationLog;
import com.qingyue.zhixue.modules.system.constant.OperationActions;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * 面试模板管理（A-TP01~A-TP06，轻悦独有；权限码在控制器层校验）。
 * 至少 1 个维度（30014）；权重合计不限、抽题/打分时归一化（结论 10）；名称唯一 30001；
 * 维度须启用；删除被发起流水引用阻断（D4-12）；编辑全量覆盖维度权重（物理删旧插新），
 * 历史报告靠维度快照不受影响（结论 31）。
 */
@Service
@RequiredArgsConstructor
public class InterviewTemplateService {

    private final InterviewTemplateMapper templateMapper;
    private final InterviewTemplateDimensionMapper templateDimensionMapper;
    private final CapabilityDimensionMapper capabilityDimensionMapper;

    /** A-TP01 模板分页：名称 / 关联学科 / 维度权重摘要 / 启用状态 */
    public PageResult<InterviewModels.TemplateListItem> page(Long subjectId, Long page, Long pageSize) {
        LambdaQueryWrapper<InterviewTemplate> wrapper = new LambdaQueryWrapper<>();
        if (subjectId != null) {
            wrapper.eq(InterviewTemplate::getSubjectId, subjectId);
        }
        wrapper.orderByDesc(InterviewTemplate::getId);
        Page<InterviewTemplate> mpPage = templateMapper.selectPage(PageUtils.toPage(page, pageSize), wrapper);
        Map<Long, List<InterviewModels.DimensionWeightView>> dimsByTemplate = loadDimensions();
        Map<Long, String> subjectNames = loadSubjectNames();
        return PageUtils.toResult(mpPage, template -> new InterviewModels.TemplateListItem(
                template.getId(), template.getName(), template.getSubjectId(),
                subjectNames.get(template.getSubjectId()), template.getStatus(), template.getVersion(),
                dimsByTemplate.getOrDefault(template.getId(), List.of())));
    }

    /** A-TP02 模板详情：基本信息 + 维度权重明细 */
    public InterviewModels.TemplateDetail detail(Long id) {
        InterviewTemplate template = requireTemplate(id);
        List<InterviewModels.DimensionWeightView> dimensions = loadDimensions()
                .getOrDefault(id, List.of());
        return new InterviewModels.TemplateDetail(template.getId(), template.getName(),
                template.getSubjectId(), loadSubjectNames().get(template.getSubjectId()),
                template.getStatus(), template.getVersion(), dimensions);
    }

    /** A-TP03 新增模板：≥1 维度（30014）、维度启用、名称唯一（30001） */
    @Transactional
    @OperationLog(action = OperationActions.CREATE, targetType = "interview_template",
            targetName = "#result.name()")
    public InterviewModels.TemplateDetail create(InterviewModels.TemplateSaveRequest request) {
        requireSubjectExists(request.getSubjectId());
        requireTemplateNameFree(request.getName().trim(), null);
        List<InterviewModels.DimensionWeight> dimensions =
                validateDimensions(request.getDimensions());
        InterviewTemplate template = new InterviewTemplate();
        template.setName(request.getName().trim());
        template.setSubjectId(request.getSubjectId());
        template.setStatus(request.getStatus() == null ? 1 : requireStatusValue(request.getStatus()));
        template.setCreatedAt(nowUtc());
        template.setUpdatedAt(nowUtc());
        templateMapper.insert(template);
        insertDimensions(template.getId(), dimensions);
        return detail(template.getId());
    }

    /** A-TP04 编辑模板：全量覆盖 dimensions（物理删旧插新）；乐观锁冲突 10004 */
    @Transactional
    @OperationLog(action = OperationActions.UPDATE, targetType = "interview_template",
            targetName = "#result.name()")
    public InterviewModels.TemplateDetail update(Long id, InterviewModels.TemplateSaveRequest request) {
        InterviewTemplate template = requireTemplate(id);
        requireClientVersion(request.getVersion(), template.getVersion());
        requireSubjectExists(request.getSubjectId());
        requireTemplateNameFree(request.getName().trim(), id);
        List<InterviewModels.DimensionWeight> dimensions =
                validateDimensions(request.getDimensions());
        template.setName(request.getName().trim());
        template.setSubjectId(request.getSubjectId());
        if (request.getStatus() != null) {
            template.setStatus(requireStatusValue(request.getStatus()));
        }
        template.setUpdatedAt(nowUtc());
        if (templateMapper.updateById(template) == 0) {
            throw new BizException(ErrorCode.CONFLICT);
        }
        templateDimensionMapper.deleteByTemplateId(id);
        insertDimensions(id, dimensions);
        return detail(id);
    }

    /** A-TP05 启用/停用（仅 1 套启用时配置页自动选中，结论 10） */
    @Transactional
    @OperationLog(action = OperationActions.STATUS_CHANGE, targetType = "interview_template",
            targetName = "#result.name()", detail = "'状态：' + #request.status")
    public InterviewModels.TemplateDetail updateStatus(Long id, StatusRequest request) {
        InterviewTemplate template = requireTemplate(id);
        template.setStatus(requireStatusValue(request.getStatus()));
        template.setUpdatedAt(nowUtc());
        if (templateMapper.updateById(template) == 0) {
            throw new BizException(ErrorCode.CONFLICT);
        }
        return detail(id);
    }

    /** A-TP06 删除模板：被发起流水引用 → 30007（D4-12）；关联权重行随模板删除一并物理清理 */
    @Transactional
    @OperationLog(action = OperationActions.DELETE, targetType = "interview_template",
            targetName = "#result.name()")
    public String delete(Long id) {
        InterviewTemplate template = requireTemplate(id);
        long launchRefs = templateMapper.countLaunchReferences(id);
        if (launchRefs > 0) {
            throw BizException.withData(ErrorCode.REFERENCED_NOT_DELETABLE,
                    "模板「" + template.getName() + "」已被 " + launchRefs + " 次面试发起引用，不可删除",
                    new LaunchReferenceCount(launchRefs));
        }
        templateDimensionMapper.deleteByTemplateId(id);
        templateMapper.softDeleteById(id);
        return template.getName();
    }

    /** A-TP06 阻断响应 data：发起流水引用数 */
    public record LaunchReferenceCount(long launchCount) {
    }

    // ==================== 内部方法 ====================

    private InterviewTemplate requireTemplate(Long id) {
        InterviewTemplate template = templateMapper.selectById(id);
        if (template == null) {
            throw new BizException(ErrorCode.NOT_FOUND, "面试模板不存在");
        }
        return template;
    }

    private void requireTemplateNameFree(String name, Long excludeId) {
        LambdaQueryWrapper<InterviewTemplate> wrapper = new LambdaQueryWrapper<InterviewTemplate>()
                .eq(InterviewTemplate::getName, name);
        if (excludeId != null) {
            wrapper.ne(InterviewTemplate::getId, excludeId);
        }
        if (templateMapper.selectCount(wrapper) > 0) {
            throw new BizException(ErrorCode.NAME_TAKEN, "模板名称已存在：" + name);
        }
    }

    /** 维度权重校验：≥1 个（30014）、无重复、维度启用、权重 > 0 */
    private List<InterviewModels.DimensionWeight> validateDimensions(
            List<InterviewModels.DimensionWeight> dimensions) {
        if (dimensions == null || dimensions.isEmpty()) {
            throw new BizException(ErrorCode.TEMPLATE_WEIGHT_INVALID, "至少需要 1 个维度");
        }
        Set<Long> seen = new LinkedHashSet<>();
        for (InterviewModels.DimensionWeight item : dimensions) {
            if (item.getWeight() == null || item.getWeight().compareTo(BigDecimal.ZERO) <= 0) {
                throw new BizException(ErrorCode.TEMPLATE_WEIGHT_INVALID, "维度权重必须大于 0");
            }
            if (!seen.add(item.getDimensionId())) {
                throw new BizException(ErrorCode.TEMPLATE_WEIGHT_INVALID, "维度不可重复");
            }
            com.qingyue.zhixue.modules.interview.entity.CapabilityDimension dimension =
                    capabilityDimensionMapper.selectById(item.getDimensionId());
            if (dimension == null) {
                throw new BizException(ErrorCode.NOT_FOUND, "存在无效维度");
            }
            if (dimension.getStatus() == null || dimension.getStatus() != 1) {
                throw new BizException(ErrorCode.TEMPLATE_WEIGHT_INVALID,
                        "维度「" + dimension.getName() + "」已停用，不参与新模板");
            }
        }
        return dimensions;
    }

    private void insertDimensions(Long templateId, List<InterviewModels.DimensionWeight> dimensions) {
        LocalDateTime now = nowUtc();
        for (InterviewModels.DimensionWeight item : dimensions) {
            InterviewTemplateDimension relation = new InterviewTemplateDimension();
            relation.setTemplateId(templateId);
            relation.setDimensionId(item.getDimensionId());
            relation.setWeight(item.getWeight());
            relation.setCreatedAt(now);
            templateDimensionMapper.insert(relation);
        }
    }

    private Map<Long, List<InterviewModels.DimensionWeightView>> loadDimensions() {
        Map<Long, List<InterviewModels.DimensionWeightView>> result = new HashMap<>();
        for (Map<String, Object> row : templateDimensionMapper.listDetails()) {
            long templateId = ((Number) row.get("templateId")).longValue();
            result.computeIfAbsent(templateId, k -> new ArrayList<>())
                    .add(new InterviewModels.DimensionWeightView(
                            ((Number) row.get("dimensionId")).longValue(),
                            (String) row.get("dimensionName"),
                            (BigDecimal) row.get("weight")));
        }
        return result;
    }

    private void requireSubjectExists(Long subjectId) {
        Long count = templateMapper.listSubjectNames().stream()
                .filter(row -> ((Number) row.get("id")).longValue() == subjectId).count();
        if (count == 0) {
            throw new BizException(ErrorCode.NOT_FOUND, "所选学科不存在");
        }
    }

    private Map<Long, String> loadSubjectNames() {
        return templateMapper.listSubjectNames().stream()
                .collect(Collectors.toMap(row -> ((Number) row.get("id")).longValue(),
                        row -> String.valueOf(row.get("name"))));
    }

    private int requireStatusValue(Integer status) {
        if (status == null || (status != 0 && status != 1)) {
            throw new BizException(ErrorCode.PARAM_INVALID, "状态取值非法");
        }
        return status;
    }

    private void requireClientVersion(Integer clientVersion, Integer currentVersion) {
        if (clientVersion != null && currentVersion != null && !clientVersion.equals(currentVersion)) {
            throw new BizException(ErrorCode.CONFLICT);
        }
    }

    private LocalDateTime nowUtc() {
        return LocalDateTime.now(ZoneOffset.UTC);
    }
}
