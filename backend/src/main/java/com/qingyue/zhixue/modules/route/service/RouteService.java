package com.qingyue.zhixue.modules.route.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.qingyue.zhixue.common.dto.StatusRequest;
import com.qingyue.zhixue.common.enums.ErrorCode;
import com.qingyue.zhixue.common.exception.BizException;
import com.qingyue.zhixue.common.response.PageResult;
import com.qingyue.zhixue.common.util.PageUtils;
import com.qingyue.zhixue.modules.route.dto.RouteModels;
import com.qingyue.zhixue.modules.route.entity.LearningRoute;
import com.qingyue.zhixue.modules.route.entity.RouteCourse;
import com.qingyue.zhixue.modules.route.mapper.RouteCourseMapper;
import com.qingyue.zhixue.modules.route.mapper.RouteMapper;
import com.qingyue.zhixue.modules.system.annotation.OperationLog;
import com.qingyue.zhixue.modules.system.constant.OperationActions;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;

/**
 * 学习路线管理（A-R01~A-R09，权限码在控制器层校验）。
 * 路线为独立实体（结论 109）；引用顺序即学习顺序；移除引用=逻辑删除，
 * 再添加同课程恢复原行复用（03 §6）；删除路线级联逻辑删除引用。
 */
@Service
@RequiredArgsConstructor
public class RouteService {

    /** 卡片课程预览条数（原型：课程预览前 4 门） */
    private static final int PREVIEW_LIMIT = 4;

    private final RouteMapper routeMapper;
    private final RouteCourseMapper routeCourseMapper;

    /** A-R01 路线卡片分页：课程数 / 总计时长 / 前 4 门课程预览 */
    public PageResult<RouteModels.CardView> page(Integer status, Long page, Long pageSize) {
        LambdaQueryWrapper<LearningRoute> wrapper = new LambdaQueryWrapper<>();
        if (status != null) {
            wrapper.eq(LearningRoute::getStatus, status);
        }
        wrapper.orderByDesc(LearningRoute::getId);
        Page<LearningRoute> mpPage = routeMapper.selectPage(PageUtils.toPage(page, pageSize), wrapper);
        List<LearningRoute> routes = mpPage.getRecords();

        Map<Long, String> subjectNames = loadSubjectNames();
        Map<Long, Long> courseCounts = new HashMap<>();
        Map<Long, Long> durationTotals = new HashMap<>();
        for (Map<String, Object> row : routeCourseMapper.aggregateByRoute()) {
            long routeId = ((Number) row.get("routeId")).longValue();
            courseCounts.put(routeId, ((Number) row.get("courseCount")).longValue());
            durationTotals.put(routeId, ((Number) row.get("totalDurationMinutes")).longValue());
        }
        Map<Long, List<RouteModels.CourseItem>> itemsByRoute = loadCourseItems(
                routes.stream().map(LearningRoute::getId).toList());

        return PageUtils.toResult(mpPage, route -> new RouteModels.CardView(
                route.getId(), route.getName(), route.getStatus(), route.getSubjectId(),
                subjectNames.get(route.getSubjectId()), route.getIcon(), route.getTargetEducation(),
                route.getAudience(), route.getDescription(),
                courseCounts.getOrDefault(route.getId(), 0L),
                durationTotals.getOrDefault(route.getId(), 0L),
                itemsByRoute.getOrDefault(route.getId(), List.of()).stream()
                        .limit(PREVIEW_LIMIT).toList(),
                route.getVersion(), route.getCreatedAt()));
    }

    /** A-R02 新建路线（name 必填；DB 无唯一约束允许重名，与 03 一致） */
    @Transactional
    @OperationLog(action = OperationActions.CREATE, targetType = "route", targetName = "#result.name()")
    public RouteModels.DetailView create(RouteModels.SaveRequest request) {
        requireSubjectExists(request.getSubjectId());
        LearningRoute route = new LearningRoute();
        applySaveRequest(route, request);
        route.setStatus(request.getStatus() == null ? 1 : requireStatusValue(request.getStatus()));
        route.setCreatedAt(nowUtc());
        route.setUpdatedAt(nowUtc());
        routeMapper.insert(route);
        return detail(route.getId());
    }

    /** A-R03 编辑基本信息（含状态切换亦可走 A-R04；乐观锁冲突 10004） */
    @Transactional
    @OperationLog(action = OperationActions.UPDATE, targetType = "route", targetName = "#result.name()")
    public RouteModels.DetailView update(Long id, RouteModels.SaveRequest request) {
        LearningRoute route = requireRoute(id);
        checkClientVersion(request.getVersion(), route.getVersion());
        requireSubjectExists(request.getSubjectId());
        applySaveRequest(route, request);
        if (request.getStatus() != null) {
            route.setStatus(requireStatusValue(request.getStatus()));
        }
        route.setUpdatedAt(nowUtc());
        if (routeMapper.updateById(route) == 0) {
            throw new BizException(ErrorCode.CONFLICT);
        }
        return detail(id);
    }

    /** A-R04 启用/禁用（禁用后学员端不可见） */
    @Transactional
    @OperationLog(action = OperationActions.STATUS_CHANGE, targetType = "route",
            targetName = "#result.name()", detail = "'状态：' + #request.status")
    public RouteModels.DetailView updateStatus(Long id, StatusRequest request) {
        LearningRoute route = requireRoute(id);
        route.setStatus(requireStatusValue(request.getStatus()));
        route.setUpdatedAt(nowUtc());
        if (routeMapper.updateById(route) == 0) {
            throw new BizException(ErrorCode.CONFLICT);
        }
        return detail(id);
    }

    /** A-R05 删除路线：级联逻辑删除 route_course；已学勾选残留行随引用失效（不参与统计，与 03 一致） */
    @Transactional
    @OperationLog(action = OperationActions.DELETE, targetType = "route", targetName = "#result.name()")
    public String delete(Long id) {
        LearningRoute route = requireRoute(id);
        routeCourseMapper.softDeleteByRoute(id);
        routeMapper.softDeleteById(id);
        return route.getName();
    }

    /** A-R06 详情 / 学员视角预览：详情卡 + 课程表格（序号/BV 号/名称/时长/排序） */
    public RouteModels.DetailView detail(Long id) {
        LearningRoute route = requireRoute(id);
        Map<Long, String> subjectNames = loadSubjectNames();
        List<RouteModels.CourseItem> courses = loadCourseItems(List.of(id))
                .getOrDefault(id, List.of());
        return new RouteModels.DetailView(route.getId(), route.getName(), route.getStatus(),
                route.getSubjectId(), subjectNames.get(route.getSubjectId()), route.getIcon(),
                route.getTargetEducation(), route.getAudience(), route.getDescription(),
                route.getVersion(), courses);
    }

    /**
     * A-R07 从课程库添加：多选追加至末尾；已添加（未删行）跳过；
     * 曾移除的同课程恢复原行复用（delete_flag 置 0，03 §6）。
     */
    @Transactional
    @OperationLog(action = OperationActions.UPDATE, targetType = "route",
            targetName = "#id", detail = "'添加课程 ' + #request.courseIds.size() + ' 门'")
    public int addCourses(Long id, RouteModels.AddCoursesRequest request) {
        requireRoute(id);
        List<Long> courseIds = request.getCourseIds();
        if (courseIds.isEmpty()) {
            throw new BizException(ErrorCode.PARAM_INVALID, "请选择要添加的课程");
        }
        if (new LinkedHashSet<>(courseIds).size() != courseIds.size()) {
            throw new BizException(ErrorCode.PARAM_INVALID, "课程选择存在重复项");
        }
        int nextSort = nextSortOrder(id);
        int added = 0;
        LocalDateTime now = nowUtc();
        for (Long courseId : courseIds) {
            if (routeCourseMapper.countActiveCourse(courseId) == 0) {
                throw new BizException(ErrorCode.NOT_FOUND, "课程不存在或已删除：" + courseId);
            }
            Map<String, Object> existing = routeCourseMapper.findRowIgnoreDeleted(id, courseId);
            if (existing != null) {
                long rowId = ((Number) existing.get("id")).longValue();
                long deleteFlag = ((Number) existing.get("deleteFlag")).longValue();
                if (deleteFlag == 0) {
                    continue; // 已添加（前端已禁用，兜底幂等跳过）
                }
                routeCourseMapper.restoreRow(rowId, nextSort++); // 删后复用原行
                added++;
                continue;
            }
            RouteCourse routeCourse = new RouteCourse();
            routeCourse.setRouteId(id);
            routeCourse.setCourseId(courseId);
            routeCourse.setSortOrder(nextSort++);
            routeCourse.setCreatedAt(now);
            routeCourse.setUpdatedAt(now);
            routeCourseMapper.insert(routeCourse);
            added++;
        }
        return added;
    }

    /** A-R08 移除课程引用（逻辑删除；该引用上的已学勾选随引用失效） */
    @Transactional
    @OperationLog(action = OperationActions.UPDATE, targetType = "route",
            targetName = "#id", detail = "'移除课程 ' + #courseId")
    public void removeCourse(Long id, Long courseId) {
        requireRoute(id);
        RouteCourse row = routeCourseMapper.selectOne(new LambdaQueryWrapper<RouteCourse>()
                .eq(RouteCourse::getRouteId, id)
                .eq(RouteCourse::getCourseId, courseId)
                .last("LIMIT 1"));
        if (row == null || row.getDeleteFlag() != null && row.getDeleteFlag() != 0) {
            throw new BizException(ErrorCode.NOT_FOUND, "该路线未引用此课程");
        }
        routeCourseMapper.softDeleteById(row.getId());
    }

    /** A-R09 ↑↓ 排序：orderedRouteCourseIds 全量传回（引用顺序即学习顺序，结论 109） */
    @Transactional
    @OperationLog(action = OperationActions.UPDATE, targetType = "route",
            targetName = "#id", detail = "'课程排序'")
    public void sortCourses(Long id, RouteModels.SortCoursesRequest request) {
        requireRoute(id);
        List<Long> orderedIds = request.getOrderedRouteCourseIds();
        List<RouteCourse> activeRows = routeCourseMapper.selectList(new LambdaQueryWrapper<RouteCourse>()
                .eq(RouteCourse::getRouteId, id));
        Set<Long> activeIds = activeRows.stream().map(RouteCourse::getId).collect(Collectors.toSet());
        Set<Long> requestedIds = new HashSet<>(orderedIds);
        if (requestedIds.size() != orderedIds.size() || !requestedIds.equals(activeIds)) {
            throw new BizException(ErrorCode.PARAM_INVALID, "排序数据与当前课程列表不一致，请刷新后重试");
        }
        LocalDateTime now = nowUtc();
        for (int i = 0; i < orderedIds.size(); i++) {
            final Long targetId = orderedIds.get(i);
            RouteCourse row = activeRows.stream()
                    .filter(r -> r.getId().equals(targetId)).findFirst().orElseThrow();
            row.setSortOrder(i + 1);
            row.setUpdatedAt(now);
            routeCourseMapper.updateById(row);
        }
    }

    // ==================== 内部方法 ====================

    private void applySaveRequest(LearningRoute route, RouteModels.SaveRequest request) {
        route.setName(request.getName().trim());
        route.setSubjectId(request.getSubjectId());
        route.setIcon(blankToNull(request.getIcon()));
        route.setTargetEducation(blankToNull(request.getTargetEducation()));
        route.setAudience(blankToNull(request.getAudience()));
        route.setDescription(blankToNull(request.getDescription()));
    }

    private LearningRoute requireRoute(Long id) {
        LearningRoute route = routeMapper.selectById(id);
        if (route == null) {
            throw new BizException(ErrorCode.NOT_FOUND, "学习路线不存在");
        }
        return route;
    }

    private void requireSubjectExists(Long subjectId) {
        // 只读校验学科存在（避免跨模块访问 subject 实体）
        Long count = routeMapper.listSubjectNames().stream()
                .filter(row -> ((Number) row.get("id")).longValue() == subjectId).count();
        if (count == 0) {
            throw new BizException(ErrorCode.NOT_FOUND, "所选学科不存在");
        }
    }

    private int nextSortOrder(Long routeId) {
        List<RouteModels.CourseItem> items = loadCourseItems(List.of(routeId))
                .getOrDefault(routeId, List.of());
        return items.stream().mapToInt(RouteModels.CourseItem::sortOrder).max().orElse(0) + 1;
    }

    /** 批量装配引用课程明细（一次查询 + 内存分组，避免路线列表行级 N+1） */
    private Map<Long, List<RouteModels.CourseItem>> loadCourseItems(List<Long> routeIds) {
        if (routeIds.isEmpty()) {
            return Map.of();
        }
        Map<Long, List<RouteModels.CourseItem>> result = new HashMap<>();
        for (Map<String, Object> row : routeCourseMapper.listRouteCourseDetails()) {
            long routeId = ((Number) row.get("routeId")).longValue();
            if (!routeIds.contains(routeId)) {
                continue;
            }
            result.computeIfAbsent(routeId, k -> new ArrayList<>()).add(toCourseItem(row));
        }
        return result;
    }

    private RouteModels.CourseItem toCourseItem(Map<String, Object> row) {
        return new RouteModels.CourseItem(
                ((Number) row.get("routeCourseId")).longValue(),
                ((Number) row.get("courseId")).longValue(),
                (String) row.get("name"),
                (String) row.get("coverUrl"),
                (String) row.get("link"),
                (String) row.get("bvid"),
                row.get("durationMinutes") == null ? null : ((Number) row.get("durationMinutes")).intValue(),
                row.get("source") == null ? null : ((Number) row.get("source")).intValue(),
                row.get("sortOrder") == null ? null : ((Number) row.get("sortOrder")).intValue());
    }

    private Map<Long, String> loadSubjectNames() {
        Map<Long, String> names = new HashMap<>();
        for (Map<String, Object> row : routeMapper.listSubjectNames()) {
            names.put(((Number) row.get("id")).longValue(), String.valueOf(row.get("name")));
        }
        return names;
    }

    private int requireStatusValue(Integer status) {
        if (status == null || (status != 0 && status != 1)) {
            throw new BizException(ErrorCode.PARAM_INVALID, "状态取值非法");
        }
        return status;
    }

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
