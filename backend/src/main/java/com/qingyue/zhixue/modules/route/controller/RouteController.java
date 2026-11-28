package com.qingyue.zhixue.modules.route.controller;

import com.qingyue.zhixue.common.dto.StatusRequest;
import com.qingyue.zhixue.common.response.PageResult;
import com.qingyue.zhixue.common.response.R;
import com.qingyue.zhixue.modules.route.dto.RouteModels;
import com.qingyue.zhixue.modules.route.service.RouteService;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

/**
 * 学习路线管理（04 §5.5，A-R01~A-R09，前缀 /api/admin/v1）。
 * 权限：route:view / add / edit / delete。
 */
@Tag(name = "管理端学习路线管理")
@RestController
@RequestMapping("/api/admin/v1/routes")
@RequiredArgsConstructor
public class RouteController {

    private final RouteService routeService;

    @Operation(summary = "A-R01 路线卡片分页", description = "课程数 / 总计时长 / 前 4 门课程预览；status 筛选")
    @GetMapping
    @PreAuthorize("hasAuthority('route:view')")
    public R<PageResult<RouteModels.CardView>> page(
            @RequestParam(required = false) Integer status,
            @RequestParam(required = false) Long page,
            @RequestParam(required = false) Long pageSize) {
        return R.ok(routeService.page(status, page, pageSize));
    }

    @Operation(summary = "A-R02 新建路线", description = "name 必填；DB 无唯一约束允许重名")
    @PostMapping
    @PreAuthorize("hasAuthority('route:add')")
    public R<RouteModels.DetailView> create(@Valid @RequestBody RouteModels.SaveRequest request) {
        return R.ok(routeService.create(request));
    }

    @Operation(summary = "A-R03 编辑基本信息", description = "含状态切换亦可走 A-R04；乐观锁冲突 10004")
    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('route:edit')")
    public R<RouteModels.DetailView> update(@PathVariable Long id,
                                            @Valid @RequestBody RouteModels.SaveRequest request) {
        return R.ok(routeService.update(id, request));
    }

    @Operation(summary = "A-R04 启用/禁用", description = "禁用后学员端不可见")
    @PutMapping("/{id}/status")
    @PreAuthorize("hasAuthority('route:edit')")
    public R<RouteModels.DetailView> updateStatus(@PathVariable Long id,
                                                  @Valid @RequestBody StatusRequest request) {
        return R.ok(routeService.updateStatus(id, request));
    }

    @Operation(summary = "A-R05 删除路线", description = "级联逻辑删除 route_course；已学勾选残留行随之失效")
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('route:delete')")
    public R<Void> delete(@PathVariable Long id) {
        routeService.delete(id);
        return R.ok();
    }

    @Operation(summary = "A-R06 路线详情", description = "详情卡 + 课程表格；兼供学员视角预览弹窗复用")
    @GetMapping("/{id}/detail")
    @PreAuthorize("hasAuthority('route:view')")
    public R<RouteModels.DetailView> detail(@PathVariable Long id) {
        return R.ok(routeService.detail(id));
    }

    @Operation(summary = "A-R07 从课程库添加", description = "多选追加至末尾；已添加跳过；移除过的恢复原行")
    @PostMapping("/{id}/courses")
    @PreAuthorize("hasAuthority('route:edit')")
    public R<Integer> addCourses(@PathVariable Long id,
                                 @Valid @RequestBody RouteModels.AddCoursesRequest request) {
        return R.ok(routeService.addCourses(id, request));
    }

    @Operation(summary = "A-R08 移除课程引用", description = "逻辑删除 route_course；已学勾选随引用失效")
    @DeleteMapping("/{id}/courses/{courseId}")
    @PreAuthorize("hasAuthority('route:edit')")
    public R<Void> removeCourse(@PathVariable Long id, @PathVariable Long courseId) {
        routeService.removeCourse(id, courseId);
        return R.ok();
    }

    @Operation(summary = "A-R09 课程↑↓排序", description = "orderedRouteCourseIds 全量传回；引用顺序即学习顺序")
    @PutMapping("/{id}/courses/sort")
    @PreAuthorize("hasAuthority('route:edit')")
    public R<Void> sortCourses(@PathVariable Long id,
                               @Valid @RequestBody RouteModels.SortCoursesRequest request) {
        routeService.sortCourses(id, request);
        return R.ok();
    }
}
