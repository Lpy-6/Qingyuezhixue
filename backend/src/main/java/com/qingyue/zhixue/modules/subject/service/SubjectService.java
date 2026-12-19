package com.qingyue.zhixue.modules.subject.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import com.qingyue.zhixue.common.dto.StatusRequest;
import com.qingyue.zhixue.common.enums.ErrorCode;
import com.qingyue.zhixue.common.exception.BizException;
import com.qingyue.zhixue.modules.system.annotation.OperationLog;
import com.qingyue.zhixue.modules.system.constant.OperationActions;
import com.qingyue.zhixue.modules.subject.dto.SortDirectionRequest;
import com.qingyue.zhixue.modules.subject.dto.StageItemView;
import com.qingyue.zhixue.modules.subject.dto.StageSaveRequest;
import com.qingyue.zhixue.modules.subject.dto.SubjectReferenceView;
import com.qingyue.zhixue.modules.subject.dto.SubjectSaveRequest;
import com.qingyue.zhixue.modules.subject.dto.SubjectStatsView;
import com.qingyue.zhixue.modules.subject.dto.SubjectView;
import com.qingyue.zhixue.modules.subject.entity.Stage;
import com.qingyue.zhixue.modules.subject.entity.Subject;
import com.qingyue.zhixue.modules.subject.mapper.StageMapper;
import com.qingyue.zhixue.modules.subject.mapper.SubjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * 学科与阶段管理（A-S01~A-S11，权限码在控制器层校验）。
 * 学科/阶段名称唯一（30001）；删除被引用阻断（30007，结论 75）；
 * 阶段删除有关联题目阻断；禁用只影响学员端可见性，不改历史数据。
 */
@Service
@RequiredArgsConstructor
public class SubjectService {

    /** 预置色板默认主题色（与原型一致，theme_color 为 NOT NULL） */
    private static final String DEFAULT_THEME_COLOR = "#4f7cff";

    private final SubjectMapper subjectMapper;
    private final StageMapper stageMapper;

    /** A-S01 统计卡 4：总学科数 / 有阶段的学科 / 阶段总数 / 题目总数 */
    public SubjectStatsView stats() {
        long totalSubjects = subjectMapper.selectCount(null);
        long totalStages = stageMapper.selectCount(null);
        long subjectsWithStages = stageMapper.selectList(
                        new LambdaQueryWrapper<Stage>().select(Stage::getSubjectId)).stream()
                .map(Stage::getSubjectId).distinct().count();
        return new SubjectStatsView(totalSubjects, subjectsWithStages, totalStages,
                subjectMapper.countAllQuestions());
    }

    /** P-B01 学员端公开学科列表：仅启用学科，按 sort_order 升序（并列按 id），带启用阶段数 */
    public List<SubjectBriefView> portalList() {
        List<Subject> subjects = subjectMapper.selectList(
                new LambdaQueryWrapper<Subject>()
                        .eq(Subject::getStatus, 1)
                        .orderByAsc(Subject::getSortOrder)
                        .orderByAsc(Subject::getId));
        if (subjects.isEmpty()) {
            return List.of();
        }
        Map<Long, Long> stageCounts = new HashMap<>();
        for (Map<String, Object> row : subjectMapper.countStagesBySubject()) {
            Object subjectId = row.get("subjectId");
            Object cnt = row.get("cnt");
            if (subjectId instanceof Number id && cnt instanceof Number count) {
                stageCounts.put(id.longValue(), count.longValue());
            }
        }
        return subjects.stream().map(subject -> new SubjectBriefView(
                subject.getId(), subject.getName(), subject.getIcon(), subject.getDescription(),
                subject.getThemeColor(), subject.getSortOrder(),
                stageCounts.getOrDefault(subject.getId(), 0L))).toList();
    }

    /** P-B01 响应项 */
    public record SubjectBriefView(
            Long id,
            String name,
            String icon,
            String description,
            String themeColor,
            Integer sortOrder,
            long stageCount
    ) {
    }

    /** A-S02 学科卡片列表（9 个左右，不分页；按 sort_order 升序，并列时按 id） */
    public List<SubjectView> list() {
        List<Subject> subjects = subjectMapper.selectList(
                new LambdaQueryWrapper<Subject>()
                        .orderByAsc(Subject::getSortOrder)
                        .orderByAsc(Subject::getId));
        Map<Long, Long> stageCounts = toCountMap(subjectMapper.countStagesBySubject(), "subjectId");
        Map<Long, Long> courseCounts = toCountMap(subjectMapper.countCoursesBySubject(), "subjectId");
        Map<Long, Long> routeCounts = toCountMap(subjectMapper.countRoutesBySubject(), "subjectId");
        Map<Long, Long> questionCounts = toCountMap(subjectMapper.countQuestionsBySubject(), "subjectId");

        // 一次查询装全部阶段与题目数，避免逐学科 N+1
        List<Stage> allStages = stageMapper.selectList(
                new LambdaQueryWrapper<Stage>()
                        .orderByAsc(Stage::getSubjectId)
                        .orderByAsc(Stage::getSortOrder)
                        .orderByAsc(Stage::getId));
        Map<Long, Long> stageQuestionCounts = toCountMap(stageMapper.countQuestionsByStage(), "stageId");
        Map<Long, List<StageItemView>> stagesBySubject = new HashMap<>();
        for (Stage stage : allStages) {
            stagesBySubject.computeIfAbsent(stage.getSubjectId(), k -> new ArrayList<>())
                    .add(new StageItemView(stage.getId(), stage.getSubjectId(), stage.getName(),
                            stage.getIcon(), stage.getSortOrder(), stage.getStatus(), stage.getVersion(),
                            stageQuestionCounts.getOrDefault(stage.getId(), 0L)));
        }

        return subjects.stream().map(subject -> new SubjectView(
                subject.getId(), subject.getName(), subject.getIcon(), subject.getDescription(),
                subject.getThemeColor(), subject.getSortOrder(), subject.getStatus(), subject.getVersion(),
                courseCounts.getOrDefault(subject.getId(), 0L),
                routeCounts.getOrDefault(subject.getId(), 0L),
                questionCounts.getOrDefault(subject.getId(), 0L),
                stagesBySubject.getOrDefault(subject.getId(), List.of()))).toList();
    }

    /** A-S03 新增学科；名称唯一 → 30001 */
    @Transactional
    @OperationLog(action = OperationActions.CREATE, targetType = "subject", targetName = "#result.name()")
    public SubjectView create(SubjectSaveRequest request) {
        String name = request.getName().trim();
        requireNameFree(name, null);
        Subject subject = new Subject();
        subject.setName(name);
        subject.setIcon(request.getIcon().trim());
        subject.setDescription(request.getDescription().trim());
        subject.setThemeColor(request.getThemeColor() == null ? DEFAULT_THEME_COLOR : request.getThemeColor());
        subject.setSortOrder(nextSubjectSortOrder());
        subject.setStatus(1);
        subject.setCreatedAt(nowUtc());
        subject.setUpdatedAt(nowUtc());
        subjectMapper.insert(subject);
        return toView(subject);
    }

    /** A-S04 编辑学科（含状态切换）；乐观锁冲突 → 10004 */
    @Transactional
    @OperationLog(action = OperationActions.UPDATE, targetType = "subject", targetName = "#result.name()")
    public SubjectView update(Long id, SubjectSaveRequest request) {
        Subject subject = requireSubject(id);
        checkClientVersion(request.getVersion(), subject.getVersion());
        String name = request.getName().trim();
        requireNameFree(name, id);
        subject.setName(name);
        subject.setIcon(request.getIcon().trim());
        subject.setDescription(request.getDescription().trim());
        if (request.getThemeColor() != null) {
            subject.setThemeColor(request.getThemeColor());
        }
        if (request.getStatus() != null) {
            requireStatusValue(request.getStatus());
            subject.setStatus(request.getStatus());
        }
        subject.setUpdatedAt(nowUtc());
        if (subjectMapper.updateById(subject) == 0) {
            throw new BizException(ErrorCode.CONFLICT);
        }
        return toView(subjectMapper.selectById(id));
    }

    /** A-S05 学科上移/下移：与相邻 sort_order 交换（一次写操作，不涉及业务字段变更） */
    @Transactional
    @OperationLog(action = OperationActions.UPDATE, targetType = "subject",
            targetName = "#id", detail = "'排序：' + #request.direction")
    public void sort(Long id, SortDirectionRequest request) {
        Subject current = requireSubject(id);
        Subject neighbor = findNeighbor(subjectMapper.selectList(null), current,
                "up".equals(request.getDirection()));
        if (neighbor == null) {
            return; // 已在边界，无需移动（幂等）
        }
        int tmp = current.getSortOrder();
        subjectMapper.update(null, new LambdaUpdateWrapper<Subject>()
                .eq(Subject::getId, current.getId())
                .set(Subject::getSortOrder, neighbor.getSortOrder())
                .set(Subject::getUpdatedAt, nowUtc()));
        subjectMapper.update(null, new LambdaUpdateWrapper<Subject>()
                .eq(Subject::getId, neighbor.getId())
                .set(Subject::getSortOrder, tmp)
                .set(Subject::getUpdatedAt, nowUtc()));
    }

    /** A-S06 删除学科：任一引用阻断 30007 并返回各类计数（结论 75 三态提示） */
    @Transactional
    @OperationLog(action = OperationActions.DELETE, targetType = "subject", targetName = "#result")
    public String delete(Long id) {
        Subject subject = requireSubject(id);
        SubjectReferenceView refs = referenceCountsOf(id);
        boolean blocked = refs.stageCount() > 0 || refs.questionCount() > 0 || refs.courseCount() > 0
                || refs.routeCount() > 0 || refs.knowledgeNodeCount() > 0
                || refs.interviewQuestionCount() > 0 || refs.templateCount() > 0 || refs.launchCount() > 0;
        if (blocked) {
            throw BizException.withData(ErrorCode.REFERENCED_NOT_DELETABLE,
                    "学科「" + subject.getName() + "」存在关联内容，不可删除", refs);
        }
        subjectMapper.softDeleteById(id);
        return subject.getName();
    }

    /** 引用计数装配（A-S06 阻断响应 data） */
    private SubjectReferenceView referenceCountsOf(Long id) {
        Map<String, Object> refs = subjectMapper.countSubjectReferences(id);
        return new SubjectReferenceView(refCount(refs, "stageCount"), refCount(refs, "questionCount"),
                refCount(refs, "courseCount"), refCount(refs, "routeCount"),
                refCount(refs, "knowledgeNodeCount"), refCount(refs, "interviewQuestionCount"),
                refCount(refs, "templateCount"), refCount(refs, "launchCount"));
    }

    // ==================== 阶段（A-S07~A-S11） ====================

    /** A-S07 新增阶段；学科内同名 → 30001 */
    @Transactional
    @OperationLog(action = OperationActions.CREATE, targetType = "stage", targetName = "#result.name()")
    public StageItemView createStage(Long subjectId, StageSaveRequest request) {
        requireSubject(subjectId);
        String name = request.getName().trim();
        requireStageNameFree(subjectId, name, null);
        Stage stage = new Stage();
        stage.setSubjectId(subjectId);
        stage.setName(name);
        stage.setIcon(blankToNull(request.getIcon()));
        stage.setSortOrder(nextStageSortOrder(subjectId));
        stage.setStatus(1);
        stage.setCreatedAt(nowUtc());
        stage.setUpdatedAt(nowUtc());
        stageMapper.insert(stage);
        return toStageView(stage);
    }

    /** A-S08 编辑阶段（含状态）；乐观锁冲突 → 10004 */
    @Transactional
    @OperationLog(action = OperationActions.UPDATE, targetType = "stage", targetName = "#result.name()")
    public StageItemView updateStage(Long subjectId, Long id, StageSaveRequest request) {
        Stage stage = requireStage(subjectId, id);
        checkClientVersion(request.getVersion(), stage.getVersion());
        String name = request.getName().trim();
        requireStageNameFree(subjectId, name, id);
        stage.setName(name);
        stage.setIcon(blankToNull(request.getIcon()));
        if (request.getStatus() != null) {
            requireStatusValue(request.getStatus());
            stage.setStatus(request.getStatus());
        }
        stage.setUpdatedAt(nowUtc());
        if (stageMapper.updateById(stage) == 0) {
            throw new BizException(ErrorCode.CONFLICT);
        }
        return toStageView(stageMapper.selectById(id));
    }

    /** A-S09 阶段上移/下移（学科内相邻交换） */
    @Transactional
    @OperationLog(action = OperationActions.UPDATE, targetType = "stage",
            targetName = "#id", detail = "'排序：' + #request.direction")
    public void sortStage(Long subjectId, SortDirectionRequest request) {
        requireSubject(subjectId);
        Stage current = requireStage(subjectId, request.getId());
        List<Stage> siblings = stageMapper.selectList(new LambdaQueryWrapper<Stage>()
                .eq(Stage::getSubjectId, subjectId));
        Stage neighbor = findNeighbor(siblings, current, "up".equals(request.getDirection()));
        if (neighbor == null) {
            return;
        }
        int tmp = current.getSortOrder();
        stageMapper.update(null, new LambdaUpdateWrapper<Stage>()
                .eq(Stage::getId, current.getId())
                .set(Stage::getSortOrder, neighbor.getSortOrder())
                .set(Stage::getUpdatedAt, nowUtc()));
        stageMapper.update(null, new LambdaUpdateWrapper<Stage>()
                .eq(Stage::getId, neighbor.getId())
                .set(Stage::getSortOrder, tmp)
                .set(Stage::getUpdatedAt, nowUtc()));
    }

    /** A-S10 阶段启用/禁用（禁用只影响学员端可见性，不改历史作答；读改写带乐观锁） */
    @Transactional
    @OperationLog(action = OperationActions.STATUS_CHANGE, targetType = "stage",
            targetName = "#result.name()", detail = "'状态：' + #request.status")
    public StageItemView updateStageStatus(Long subjectId, Long id, StatusRequest request) {
        Stage stage = requireStage(subjectId, id);
        requireStatusValue(request.getStatus());
        stage.setStatus(request.getStatus());
        stage.setUpdatedAt(nowUtc());
        if (stageMapper.updateById(stage) == 0) {
            throw new BizException(ErrorCode.CONFLICT);
        }
        return toStageView(stageMapper.selectById(id));
    }

    /** A-S11 删除阶段：有关联题目阻断 30007（响应含题目数供提示） */
    @Transactional
    @OperationLog(action = OperationActions.DELETE, targetType = "stage", targetName = "#result.name()")
    public String deleteStage(Long subjectId, Long id) {
        Stage stage = requireStage(subjectId, id);
        long questionCount = stageMapper.countQuestionsByStageId(id);
        if (questionCount > 0) {
            throw BizException.withData(ErrorCode.REFERENCED_NOT_DELETABLE,
                    "阶段「" + stage.getName() + "」关联 " + questionCount + " 道题目，不可删除",
                    new StageQuestionCount(questionCount));
        }
        stageMapper.softDeleteById(id);
        return stage.getName();
    }

    /** A-S11 阻断响应 data：关联题目数 */
    public record StageQuestionCount(long questionCount) {
    }

    // ==================== 内部方法 ====================

    private Subject requireSubject(Long id) {
        Subject subject = subjectMapper.selectById(id);
        if (subject == null) {
            throw new BizException(ErrorCode.NOT_FOUND, "学科不存在");
        }
        return subject;
    }

    private Stage requireStage(Long subjectId, Long id) {
        Stage stage = stageMapper.selectById(id);
        if (stage == null || !stage.getSubjectId().equals(subjectId)) {
            throw new BizException(ErrorCode.NOT_FOUND, "阶段不存在");
        }
        return stage;
    }

    private void requireNameFree(String name, Long excludeId) {
        LambdaQueryWrapper<Subject> wrapper = new LambdaQueryWrapper<Subject>().eq(Subject::getName, name);
        if (excludeId != null) {
            wrapper.ne(Subject::getId, excludeId);
        }
        if (subjectMapper.selectCount(wrapper) > 0) {
            throw new BizException(ErrorCode.NAME_TAKEN, "学科名称已存在：" + name);
        }
    }

    private void requireStageNameFree(Long subjectId, String name, Long excludeId) {
        LambdaQueryWrapper<Stage> wrapper = new LambdaQueryWrapper<Stage>()
                .eq(Stage::getSubjectId, subjectId)
                .eq(Stage::getName, name);
        if (excludeId != null) {
            wrapper.ne(Stage::getId, excludeId);
        }
        if (stageMapper.selectCount(wrapper) > 0) {
            throw new BizException(ErrorCode.NAME_TAKEN, "该学科下阶段名称已存在：" + name);
        }
    }

    private int nextSubjectSortOrder() {
        Integer max = subjectMapper.selectList(new LambdaQueryWrapper<Subject>()
                        .orderByDesc(Subject::getSortOrder).last("LIMIT 1")).stream()
                .findFirst().map(Subject::getSortOrder).orElse(0);
        return max + 1;
    }

    private int nextStageSortOrder(Long subjectId) {
        Integer max = stageMapper.selectList(new LambdaQueryWrapper<Stage>()
                        .eq(Stage::getSubjectId, subjectId)
                        .orderByDesc(Stage::getSortOrder).last("LIMIT 1")).stream()
                .findFirst().map(Stage::getSortOrder).orElse(0);
        return max + 1;
    }

    /** 相邻实体查找：up 取 sort_order 小于当前的最大者，down 取大于当前的最小者（并列时按 id） */
    private <T> T findNeighbor(List<T> all, T current,
                               java.util.function.Function<T, Long> idOf,
                               java.util.function.Function<T, Integer> sortOf,
                               boolean up) {
        int currentSort = sortOf.apply(current);
        Comparator<T> bySort = Comparator.comparingInt(sortOf::apply).thenComparingLong(idOf::apply);
        return all.stream()
                .filter(item -> item != current)
                .filter(item -> up ? sortOf.apply(item) < currentSort : sortOf.apply(item) > currentSort)
                .min(up ? bySort.reversed() : bySort)
                .orElse(null);
    }

    private Subject findNeighbor(List<Subject> all, Subject current, boolean up) {
        return findNeighbor(all, current, Subject::getId, Subject::getSortOrder, up);
    }

    private Stage findNeighbor(List<Stage> all, Stage current, boolean up) {
        return findNeighbor(all, current, Stage::getId, Stage::getSortOrder, up);
    }

    private StageItemView toStageView(Stage stage) {
        return new StageItemView(stage.getId(), stage.getSubjectId(), stage.getName(), stage.getIcon(),
                stage.getSortOrder(), stage.getStatus(), stage.getVersion(),
                stageMapper.countQuestionsByStageId(stage.getId()));
    }

    private SubjectView toView(Subject subject) {
        // 单实体转视图：复用 list() 的计数装配代价高，这里按需单查（学科数少，可接受）
        Map<Long, Long> courseCounts = toCountMap(subjectMapper.countCoursesBySubject(), "subjectId");
        Map<Long, Long> routeCounts = toCountMap(subjectMapper.countRoutesBySubject(), "subjectId");
        Map<Long, Long> questionCounts = toCountMap(subjectMapper.countQuestionsBySubject(), "subjectId");
        List<StageItemView> stages = stageMapper.selectList(new LambdaQueryWrapper<Stage>()
                        .eq(Stage::getSubjectId, subject.getId())
                        .orderByAsc(Stage::getSortOrder).orderByAsc(Stage::getId)).stream()
                .map(this::toStageView).toList();
        return new SubjectView(subject.getId(), subject.getName(), subject.getIcon(), subject.getDescription(),
                subject.getThemeColor(), subject.getSortOrder(), subject.getStatus(), subject.getVersion(),
                courseCounts.getOrDefault(subject.getId(), 0L),
                routeCounts.getOrDefault(subject.getId(), 0L),
                questionCounts.getOrDefault(subject.getId(), 0L),
                stages);
    }

    private Map<Long, Long> toCountMap(List<Map<String, Object>> rows, String idKey) {
        Map<Long, Long> map = new HashMap<>();
        for (Map<String, Object> row : rows) {
            Object id = row.get(idKey);
            if (id == null) {
                continue;
            }
            map.put(((Number) id).longValue(), ((Number) row.get("cnt")).longValue());
        }
        return map;
    }

    private long refCount(Map<String, Object> refs, String key) {
        Object value = refs.get(key);
        return value instanceof Number number ? number.longValue() : 0L;
    }

    private void requireStatusValue(Integer status) {
        if (status == null || (status != 0 && status != 1)) {
            throw new BizException(ErrorCode.PARAM_INVALID, "状态取值非法");
        }
    }

    /** 乐观锁（D4-14）：客户端携带读取时的 version，与服务端当前值不一致 → 10004 */
    private void checkClientVersion(Integer clientVersion, Integer currentVersion) {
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
