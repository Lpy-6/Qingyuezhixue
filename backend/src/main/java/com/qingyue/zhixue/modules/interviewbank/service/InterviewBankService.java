package com.qingyue.zhixue.modules.interviewbank.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.qingyue.zhixue.common.dto.StatusRequest;
import com.qingyue.zhixue.common.enums.ErrorCode;
import com.qingyue.zhixue.common.exception.BizException;
import com.qingyue.zhixue.common.response.PageResult;
import com.qingyue.zhixue.common.util.PageUtils;
import com.qingyue.zhixue.modules.interviewbank.dto.InterviewBankModels;
import com.qingyue.zhixue.modules.interviewbank.entity.InterviewQuestion;
import com.qingyue.zhixue.modules.interviewbank.entity.InterviewQuestionKnowledge;
import com.qingyue.zhixue.modules.interviewbank.entity.InterviewTopic;
import com.qingyue.zhixue.modules.interviewbank.mapper.InterviewQuestionKnowledgeMapper;
import com.qingyue.zhixue.modules.interviewbank.mapper.InterviewQuestionMapper;
import com.qingyue.zhixue.modules.interviewbank.mapper.InterviewTopicMapper;
import com.qingyue.zhixue.modules.system.annotation.OperationLog;
import com.qingyue.zhixue.modules.system.constant.OperationActions;
import com.qingyue.zhixue.modules.system.dto.BatchOperationResult;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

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
 * 面试题库（A-I01~A-I06、A-I12~A-I16）与 Markdown/Excel 导入（A-I07~A-I10）。
 * 与刷题题库物理分离（结论 16）；不参与审核流，启停用治理（结论 57）；
 * 知识点与刷题库共用同一棵树（结论 22）；删除不阻断（历史面试靠逐题快照，结论 68）。
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class InterviewBankService {

    private static final int STATUS_ENABLED = 1;
    private static final int STATUS_DISABLED = 2;
    private static final int DIFFICULTY_DEFAULT = 2;
    private static final int SOURCE_MANUAL = 1;
    private static final int SOURCE_MARKDOWN = 2;
    private static final int SOURCE_EXCEL = 3;


    private final InterviewQuestionMapper interviewQuestionMapper;
    private final InterviewTopicMapper interviewTopicMapper;
    private final InterviewQuestionKnowledgeMapper knowledgeRelationMapper;

    // ==================== A-I01~A-I02 查询 ====================

    /** A-I01 列表：topic 与 unclassified=true 互斥；知识点筛选走共用知识点树 */
    public PageResult<InterviewBankModels.ListItem> page(String keyword, Long subjectId, String topic,
                                                         Long knowledgeNodeId, Integer difficulty,
                                                         Boolean unclassified, Integer status,
                                                         Long page, Long pageSize) {
        if (topic != null && !topic.isBlank() && Boolean.TRUE.equals(unclassified)) {
            throw new BizException(ErrorCode.PARAM_INVALID, "topic 与 unclassified 筛选互斥");
        }
        LambdaQueryWrapper<InterviewQuestion> wrapper = new LambdaQueryWrapper<>();
        if (keyword != null && !keyword.isBlank()) {
            wrapper.like(InterviewQuestion::getContent, keyword.trim());
        }
        if (subjectId != null) {
            wrapper.eq(InterviewQuestion::getSubjectId, subjectId);
        }
        if (Boolean.TRUE.equals(unclassified)) {
            wrapper.isNull(InterviewQuestion::getTopic);
        } else if (topic != null && !topic.isBlank()) {
            wrapper.eq(InterviewQuestion::getTopic, topic.trim());
        }
        if (difficulty != null) {
            wrapper.eq(InterviewQuestion::getDifficulty, difficulty);
        }
        if (status != null) {
            wrapper.eq(InterviewQuestion::getStatus, status);
        }
        List<Long> knowledgeQuestionIds = null;
        if (knowledgeNodeId != null) {
            knowledgeQuestionIds = knowledgeRelationMapper.listQuestionIdsByNodeId(knowledgeNodeId);
            if (knowledgeQuestionIds.isEmpty()) {
                return new PageResult<>(List.of(), 0, 1, PageUtils.DEFAULT_PAGE_SIZE);
            }
            wrapper.in(InterviewQuestion::getId, knowledgeQuestionIds);
        }
        wrapper.orderByDesc(InterviewQuestion::getId);
        Page<InterviewQuestion> mpPage = interviewQuestionMapper.selectPage(
                PageUtils.toPage(page, pageSize), wrapper);
        Map<Long, String> subjectNames = loadSubjectNames();
        Set<String> topicNames = loadTopicNames();
        Map<Long, List<String>> knowledgeByQuestion = loadKnowledge(
                mpPage.getRecords().stream().map(InterviewQuestion::getId).toList());
        return PageUtils.toResult(mpPage, q -> new InterviewBankModels.ListItem(
                q.getId(), q.getContent(), q.getSubjectId(),
                subjectNames.get(q.getSubjectId()), q.getSourceType(), q.getSourceDocName(),
                q.getDifficulty(), q.getTopic(),
                q.getTopic() != null && !topicNames.contains(q.getTopic()),
                knowledgeByQuestion.getOrDefault(q.getId(), List.of()),
                q.getStatus(), q.getCreatedAt()));
    }

    /** A-I02 详情 */
    public InterviewBankModels.Detail detail(Long id) {
        InterviewQuestion question = requireQuestion(id);
        Map<Long, String> subjectNames = loadSubjectNames();
        Set<String> topicNames = loadTopicNames();
        List<InterviewBankModels.KnowledgeNodeRef> nodes = knowledgeRelationMapper
                .listKnowledgeByQuestionIds(List.of(id)).stream()
                .map(row -> new InterviewBankModels.KnowledgeNodeRef(
                        ((Number) row.get("nodeId")).longValue(), (String) row.get("name"),
                        row.get("parentId") == null ? null : ((Number) row.get("parentId")).longValue(),
                        (String) row.get("parentName")))
                .toList();
        return new InterviewBankModels.Detail(question.getId(), question.getSubjectId(),
                subjectNames.get(question.getSubjectId()), question.getContent(),
                question.getReferenceAnswer(), question.getScoringPoints(), nodes,
                question.getTopic(), question.getTopic() != null && !topicNames.contains(question.getTopic()),
                question.getDifficulty(), question.getTags(), question.getSourceType(),
                question.getSourceDocName(), question.getStatus(), question.getVersion(),
                question.getCreatedAt());
    }

    // ==================== A-I03~A-I06 单题维护 ====================

    /** A-I03 手工录入：status=1 启用；source_type=1；知识点 1–3 个同学科 */
    @Transactional
    @OperationLog(action = OperationActions.CREATE, targetType = "interview_question",
            targetName = "'面试题'", detail = "'方向：' + #result.subjectName()")
    public InterviewBankModels.Detail create(InterviewBankModels.SaveRequest request) {
        requireSubjectExists(request.getSubjectId());
        List<Long> knowledgeNodeIds = validateKnowledgeNodes(request.getSubjectId(),
                request.getKnowledgeNodeIds());
        InterviewQuestion question = new InterviewQuestion();
        applySaveRequest(question, request);
        question.setStatus(STATUS_ENABLED);
        question.setSourceType(SOURCE_MANUAL);
        question.setCreatedAt(nowUtc());
        question.setUpdatedAt(nowUtc());
        interviewQuestionMapper.insert(question);
        insertKnowledge(question.getId(), knowledgeNodeIds);
        return detail(question.getId());
    }

    /** A-I04 编辑：题干/参考答案/得分点/主题（含「未分类」清空）/难度/知识点/标签；覆盖式重建知识点 */
    @Transactional
    @OperationLog(action = OperationActions.UPDATE, targetType = "interview_question", targetName = "#id")
    public InterviewBankModels.Detail update(Long id, InterviewBankModels.SaveRequest request) {
        InterviewQuestion question = requireQuestion(id);
        requireClientVersion(request.getVersion(), question.getVersion());
        requireSubjectExists(request.getSubjectId());
        List<Long> knowledgeNodeIds = validateKnowledgeNodes(request.getSubjectId(),
                request.getKnowledgeNodeIds());
        applySaveRequest(question, request);
        question.setUpdatedAt(nowUtc());
        if (interviewQuestionMapper.updateById(question) == 0) {
            throw new BizException(ErrorCode.CONFLICT);
        }
        knowledgeRelationMapper.deleteByQuestionId(id);
        insertKnowledge(id, knowledgeNodeIds);
        return detail(id);
    }

    /** A-I05 启用/停用：status 1 启用 / 2 停用（停用不参与抽题、不影响历史，结论 57） */
    @Transactional
    @OperationLog(action = OperationActions.STATUS_CHANGE, targetType = "interview_question",
            targetName = "#id", detail = "'状态：' + #request.status")
    public void updateStatus(Long id, StatusRequest request) {
        InterviewQuestion question = requireQuestion(id);
        Integer status = request.getStatus();
        if (status == null || (status != STATUS_ENABLED && status != STATUS_DISABLED)) {
            throw new BizException(ErrorCode.PARAM_INVALID, "状态取值须为 1 启用 / 2 停用");
        }
        interviewQuestionMapper.update(null, new LambdaUpdateWrapper<InterviewQuestion>()
                .eq(InterviewQuestion::getId, id)
                .eq(InterviewQuestion::getVersion, question.getVersion())
                .set(InterviewQuestion::getVersion, question.getVersion() + 1)
                .set(InterviewQuestion::getStatus, status)
                .set(InterviewQuestion::getUpdatedAt, nowUtc()));
    }

    /** A-I06 删除：逻辑删除；被历史面试记录引用不影响（逐题评分存快照） */
    @Transactional
    @OperationLog(action = OperationActions.DELETE, targetType = "interview_question",
            targetName = "#id")
    public void delete(Long id) {
        requireQuestion(id);
        interviewQuestionMapper.softDeleteById(id);
    }

    /** A-I16 批量删除：部分成功语义；删除不阻断，历史面试靠逐题快照不受影响（结论 68） */
    @Transactional
    @OperationLog(action = OperationActions.DELETE, targetType = "interview_question",
            targetName = "'面试题批量删除'", detail = "#result.success() + ' 道成功'")
    public BatchOperationResult batchDelete(InterviewBankModels.BatchDeleteRequest request) {
        List<Long> ids = request.getIds().stream().distinct().toList();
        // 一次查存在集，避免循环单查（开发规范 10）
        Set<Long> existing = interviewQuestionMapper.selectBatchIds(ids).stream()
                .map(InterviewQuestion::getId)
                .collect(Collectors.toSet());
        List<BatchOperationResult.SkippedItem> skipped = new ArrayList<>();
        int success = 0;
        for (Long id : ids) {
            if (!existing.contains(id)) {
                skipped.add(new BatchOperationResult.SkippedItem(id, "题目不存在"));
                continue;
            }
            interviewQuestionMapper.softDeleteById(id);
            success++;
        }
        return new BatchOperationResult(success, skipped);
    }

    // ==================== A-I12~A-I15 topic 词表 ====================

    /** A-I12 词表分页：含 0 题主题与各主题题目数 */
    public PageResult<InterviewBankModels.TopicItem> topicPage(Long page, Long pageSize) {
        Page<InterviewTopic> mpPage = interviewTopicMapper.selectPage(PageUtils.toPage(page, pageSize),
                new LambdaQueryWrapper<InterviewTopic>()
                        .orderByAsc(InterviewTopic::getSortOrder)
                        .orderByAsc(InterviewTopic::getId));
        Map<String, Long> counts = interviewQuestionMapper.countByTopic().stream()
                .collect(Collectors.toMap(row -> String.valueOf(row.get("topic")),
                        row -> ((Number) row.get("cnt")).longValue()));
        return PageUtils.toResult(mpPage, topic -> new InterviewBankModels.TopicItem(
                topic.getId(), topic.getName(), topic.getSortOrder(), topic.getVersion(),
                counts.getOrDefault(topic.getName(), 0L), false));
    }

    /** A-I13 词表新增：名称唯一 → 30001 */
    @Transactional
    @OperationLog(action = OperationActions.CREATE, targetType = "interview_topic",
            targetName = "#result.name()")
    public InterviewBankModels.TopicItem createTopic(InterviewBankModels.TopicSaveRequest request) {
        String name = request.getName().trim();
        requireTopicNameFree(name, null);
        InterviewTopic topic = new InterviewTopic();
        topic.setName(name);
        topic.setSortOrder(request.getSortOrder() == null ? 0 : request.getSortOrder());
        topic.setCreatedAt(nowUtc());
        topic.setUpdatedAt(nowUtc());
        interviewTopicMapper.insert(topic);
        return new InterviewBankModels.TopicItem(topic.getId(), topic.getName(), topic.getSortOrder(),
                topic.getVersion(), 0, false);
    }

    /** A-I13 词表编辑（乐观锁冲突 10004） */
    @Transactional
    @OperationLog(action = OperationActions.UPDATE, targetType = "interview_topic",
            targetName = "#result.name()")
    public InterviewBankModels.TopicItem updateTopic(Long id, InterviewBankModels.TopicSaveRequest request) {
        InterviewTopic topic = requireTopic(id);
        requireClientVersion(request.getVersion(), topic.getVersion());
        String name = request.getName().trim();
        if (!name.equals(topic.getName())) {
            requireTopicNameFree(name, id);
            // 既有题目按名称引用 topic；改名会脱离引用，须一并迁移（否则题目变成词表外标注）
            long referenced = interviewTopicMapper.countQuestionsByTopicName(topic.getName());
            if (referenced > 0) {
                interviewQuestionMapper.update(null, new LambdaUpdateWrapper<InterviewQuestion>()
                        .eq(InterviewQuestion::getTopic, topic.getName())
                        .set(InterviewQuestion::getTopic, name)
                        .set(InterviewQuestion::getUpdatedAt, nowUtc()));
            }
        }
        topic.setName(name);
        if (request.getSortOrder() != null) {
            topic.setSortOrder(request.getSortOrder());
        }
        topic.setUpdatedAt(nowUtc());
        if (interviewTopicMapper.updateById(topic) == 0) {
            throw new BizException(ErrorCode.CONFLICT);
        }
        return new InterviewBankModels.TopicItem(topic.getId(), topic.getName(), topic.getSortOrder(),
                topic.getVersion() + 1, interviewTopicMapper.countQuestionsByTopicName(name), false);
    }

    /** A-I14 删除词表项：下有题目引用 → 30007（防归类丢失） */
    @Transactional
    @OperationLog(action = OperationActions.DELETE, targetType = "interview_topic",
            targetName = "#result.name()")
    public String deleteTopic(Long id) {
        InterviewTopic topic = requireTopic(id);
        long referenced = interviewTopicMapper.countQuestionsByTopicName(topic.getName());
        if (referenced > 0) {
            throw BizException.withData(ErrorCode.REFERENCED_NOT_DELETABLE,
                    "主题「" + topic.getName() + "」下有 " + referenced + " 道题目，不可删除",
                    new TopicReferenceCount(referenced));
        }
        interviewTopicMapper.softDeleteById(id);
        return topic.getName();
    }

    /** A-I14 阻断响应 data：题目数 */
    public record TopicReferenceCount(long questionCount) {
    }

    /** A-I15 全量主题下拉项（含「未分类」，不分页） */
    public List<InterviewBankModels.TopicOption> topicOptions() {
        List<InterviewBankModels.TopicOption> options = new ArrayList<>();
        options.add(new InterviewBankModels.TopicOption(null, "未分类"));
        for (InterviewTopic topic : interviewTopicMapper.selectList(
                new LambdaQueryWrapper<InterviewTopic>()
                        .orderByAsc(InterviewTopic::getSortOrder)
                        .orderByAsc(InterviewTopic::getId))) {
            options.add(new InterviewBankModels.TopicOption(topic.getId(), topic.getName()));
        }
        return options;
    }

    // ==================== 内部方法 ====================

    private InterviewQuestion requireQuestion(Long id) {
        InterviewQuestion question = interviewQuestionMapper.selectById(id);
        if (question == null) {
            throw new BizException(ErrorCode.NOT_FOUND, "面试题不存在");
        }
        return question;
    }

    private InterviewTopic requireTopic(Long id) {
        InterviewTopic topic = interviewTopicMapper.selectById(id);
        if (topic == null) {
            throw new BizException(ErrorCode.NOT_FOUND, "主题不存在");
        }
        return topic;
    }

    private void applySaveRequest(InterviewQuestion question, InterviewBankModels.SaveRequest request) {
        question.setSubjectId(request.getSubjectId());
        question.setContent(request.getContent().trim());
        question.setReferenceAnswer(blankToNull(request.getReferenceAnswer()));
        question.setScoringPoints(request.getScoringPoints() == null ? List.of()
                : request.getScoringPoints().stream()
                        .filter(p -> p != null && !p.isBlank()).map(String::trim).toList());
        // 主题提交空串=「未分类」清空（A-I04 编辑语义）
        question.setTopic(request.getTopic() == null || request.getTopic().isBlank()
                ? null : request.getTopic().trim());
        question.setDifficulty(request.getDifficulty() == null ? DIFFICULTY_DEFAULT : request.getDifficulty());
        question.setTags(blankToNull(request.getTags()));
    }

    private void requireSubjectExists(Long subjectId) {
        Long count = interviewQuestionMapper.listSubjectNames().stream()
                .filter(row -> ((Number) row.get("id")).longValue() == subjectId).count();
        if (count == 0) {
            throw new BizException(ErrorCode.NOT_FOUND, "所选学科不存在");
        }
    }

    /** 知识点校验：1–3 个、启用、属同学科受控树（结论 22/44） */
    private List<Long> validateKnowledgeNodes(Long subjectId, List<Long> knowledgeNodeIds) {
        if (knowledgeNodeIds == null || knowledgeNodeIds.isEmpty()) {
            throw new BizException(ErrorCode.PARAM_INVALID, "知识点须为 1–3 个");
        }
        List<Long> distinctIds = knowledgeNodeIds.stream().distinct().toList();
        List<Map<String, Object>> nodes = knowledgeRelationMapper.listNodeInfo(distinctIds);
        if (nodes.size() != distinctIds.size()) {
            throw new BizException(ErrorCode.NOT_FOUND, "存在无效知识点");
        }
        for (Map<String, Object> node : nodes) {
            if (((Number) node.get("subjectId")).longValue() != subjectId) {
                throw new BizException(ErrorCode.PARAM_INVALID, "知识点须属于题目所在学科");
            }
            if (((Number) node.get("status")).intValue() != 1) {
                throw new BizException(ErrorCode.PARAM_INVALID, "存在已停用知识点，停用节点不参与新录入");
            }
        }
        return distinctIds;
    }

    private void insertKnowledge(Long questionId, List<Long> knowledgeNodeIds) {
        LocalDateTime now = nowUtc();
        for (Long nodeId : knowledgeNodeIds) {
            InterviewQuestionKnowledge relation = new InterviewQuestionKnowledge();
            relation.setInterviewQuestionId(questionId);
            relation.setKnowledgeNodeId(nodeId);
            relation.setCreatedAt(now);
            knowledgeRelationMapper.insert(relation);
        }
    }

    private void requireTopicNameFree(String name, Long excludeId) {
        LambdaQueryWrapper<InterviewTopic> wrapper = new LambdaQueryWrapper<InterviewTopic>()
                .eq(InterviewTopic::getName, name);
        if (excludeId != null) {
            wrapper.ne(InterviewTopic::getId, excludeId);
        }
        if (interviewTopicMapper.selectCount(wrapper) > 0) {
            throw new BizException(ErrorCode.NAME_TAKEN, "主题名称已存在：" + name);
        }
    }

    private Map<Long, String> loadSubjectNames() {
        Map<Long, String> names = new HashMap<>();
        for (Map<String, Object> row : interviewQuestionMapper.listSubjectNames()) {
            names.put(((Number) row.get("id")).longValue(), String.valueOf(row.get("name")));
        }
        return names;
    }

    private Set<String> loadTopicNames() {
        return interviewTopicMapper.selectList(null).stream()
                .map(InterviewTopic::getName).collect(Collectors.toSet());
    }

    private Map<Long, List<String>> loadKnowledge(List<Long> questionIds) {
        if (questionIds.isEmpty()) {
            return Map.of();
        }
        Map<Long, List<String>> result = new HashMap<>();
        for (Map<String, Object> row : knowledgeRelationMapper.listKnowledgeByQuestionIds(questionIds)) {
            result.computeIfAbsent(((Number) row.get("questionId")).longValue(), k -> new ArrayList<>())
                    .add((String) row.get("name"));
        }
        return result;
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

    /** A-I15 用词表名集合（导入校验主题命中） */
    Set<String> topicNames() {
        return loadTopicNames();
    }

    /** 批量查询知识点节点信息（导入用；本模块内只读访问共用树） */
    List<Map<String, Object>> listAllNodeInfo() {
        return knowledgeRelationMapper.listAllNodeInfo();
    }

    // ==================== 供导入导出服务复用的取数委托（同模块内协作） ====================

    public void requireSubjectExistsPublic(Long subjectId) {
        requireSubjectExists(subjectId);
    }

    public List<Map<String, Object>> listNodeInfoPublic(List<Long> nodeIds) {
        return knowledgeRelationMapper.listNodeInfo(nodeIds);
    }

    public Map<Long, List<String>> loadKnowledgePublic(List<Long> questionIds) {
        return loadKnowledge(questionIds);
    }

    public List<Long> questionIdsByKnowledgeNode(Long nodeId) {
        return knowledgeRelationMapper.listQuestionIdsByNodeId(nodeId);
    }
}
