package com.qingyue.zhixue.modules.course.controller;

import com.alibaba.excel.EasyExcel;
import com.qingyue.zhixue.common.response.PageResult;
import com.qingyue.zhixue.common.response.R;
import com.qingyue.zhixue.modules.course.dto.CourseImportModels;
import com.qingyue.zhixue.modules.course.dto.CourseSaveRequest;
import com.qingyue.zhixue.modules.course.dto.CourseStatsView;
import com.qingyue.zhixue.modules.course.dto.CourseView;
import com.qingyue.zhixue.modules.course.service.CourseService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.MediaType;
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
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

/**
 * B 站课程库（04 §5.4，A-C01~A-C08，前缀 /api/admin/v1）。
 * 权限：course:view / add（含导入）/ edit / delete。
 * 被路线引用删除阻断 30007（data 携带 routeCount）；BV 号由服务端解析（D4-10）。
 * 2026-11-29 修订：多学科（course_subject）；A-C06 改 Excel 两段式导入并补充模板下载。
 */
@Tag(name = "管理端B站课程库")
@RestController
@RequestMapping("/api/admin/v1/courses")
@RequiredArgsConstructor
public class CourseController {

    private final CourseService courseService;

    @Operation(summary = "A-C01 课程库统计卡", description = "课程总数 / 总时长 / 关联学科数（其他学科不计入）+ 孤课数")
    @GetMapping("/stats")
    @PreAuthorize("hasAuthority('course:view')")
    public R<CourseStatsView> stats() {
        return R.ok(courseService.stats());
    }

    @Operation(summary = "A-C02 课程分页列表", description = "keyword 标题模糊；subjectId=0 其他学科，任一关联学科命中即计入；orphan=true 只看孤课")
    @GetMapping
    @PreAuthorize("hasAuthority('course:view')")
    public R<PageResult<CourseView>> page(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) Long subjectId,
            @RequestParam(required = false) Integer source,
            @RequestParam(required = false) Boolean orphan,
            @RequestParam(required = false) Long page,
            @RequestParam(required = false) Long pageSize) {
        return R.ok(courseService.page(keyword, subjectId, source, orphan, page, pageSize));
    }

    @Operation(summary = "A-C03 新增课程", description = "服务端从 link 解析 bvid；subjectIds 多选，首个=主学科，空=其他学科")
    @PostMapping
    @PreAuthorize("hasAuthority('course:add')")
    public R<CourseView> create(@Valid @RequestBody CourseSaveRequest request) {
        return R.ok(courseService.create(request));
    }

    @Operation(summary = "A-C04 编辑课程", description = "bvid 随 link 重新解析；关联学科覆盖式重建；乐观锁冲突 10004")
    @PutMapping("/{id}")
    @PreAuthorize("hasAuthority('course:edit')")
    public R<CourseView> update(@PathVariable Long id, @Valid @RequestBody CourseSaveRequest request) {
        return R.ok(courseService.update(id, request));
    }

    @Operation(summary = "A-C05 删除课程", description = "被路线引用阻断 30007，data 携带 routeCount")
    @DeleteMapping("/{id}")
    @PreAuthorize("hasAuthority('course:delete')")
    public R<Void> delete(@PathVariable Long id) {
        courseService.delete(id);
        return R.ok();
    }

    @Operation(summary = "A-C06 Excel 导入预览", description = "列：课程名称/所属学科(逗号分隔多学科)/来源/时长(分钟)/BV号/封面；≤1000 行逐行校验；返回 30 分钟预览 token")
    @PostMapping(value = "/import/preview", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAuthority('course:add')")
    public R<CourseImportModels.PreviewResult> importPreview(@RequestParam("file") MultipartFile file) {
        return R.ok(courseService.importPreview(file));
    }

    @Operation(summary = "A-C07 批量导入确认", description = "凭 previewToken 单事务全量成功或回滚；token 失效 10003")
    @PostMapping("/import/confirm")
    @PreAuthorize("hasAuthority('course:add')")
    public R<Integer> importConfirm(@Valid @RequestBody CourseImportModels.ConfirmRequest request) {
        return R.ok(courseService.importConfirm(request.getPreviewToken()));
    }

    @Operation(summary = "下载课程导入模板", description = "xlsx，含表头与示例行（2026-11-29 随 Excel 导入补充）")
    @GetMapping("/import/template")
    @PreAuthorize("hasAuthority('course:add')")
    public void template(HttpServletResponse response) throws IOException {
        String fileName = URLEncoder.encode("课程导入模板.xlsx", StandardCharsets.UTF_8);
        response.setContentType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        response.setHeader("Content-Disposition", "attachment; filename*=UTF-8''" + fileName);
        EasyExcel.write(response.getOutputStream(), CourseImportModels.ExcelRow.class)
                .sheet("课程导入").doWrite(templateRows());
    }

    @Operation(summary = "A-C08 孤课视图", description = "未被任何路线引用的课程（需求 10.5 界面要求）")
    @GetMapping("/orphans")
    @PreAuthorize("hasAuthority('course:view')")
    public R<PageResult<CourseView>> orphans(
            @RequestParam(required = false) Long page,
            @RequestParam(required = false) Long pageSize) {
        return R.ok(courseService.orphans(page, pageSize));
    }

    /** 模板示例行（与用户实际数据列格式一致） */
    private List<CourseImportModels.ExcelRow> templateRows() {
        List<CourseImportModels.ExcelRow> rows = new ArrayList<>();
        CourseImportModels.ExcelRow example = new CourseImportModels.ExcelRow();
        example.setName("Spring Boot 从入门到实战");
        example.setSubjects("Java 后端开发");
        example.setSource("B站");
        example.setDurationMinutes("293");
        example.setBvid("BV1WWYE6LEzx");
        example.setCoverUrl("https://i0.hdslb.com/bfs/archive/example.jpg");
        rows.add(example);
        CourseImportModels.ExcelRow multi = new CourseImportModels.ExcelRow();
        multi.setName("多学科课程示例（所属学科逗号分隔）");
        multi.setSubjects("AI测试,AI大模型开发,AI应用与智能体开发");
        multi.setSource("B站");
        multi.setDurationMinutes("2272");
        multi.setBvid("BV1m6G26yEue");
        multi.setCoverUrl("");
        rows.add(multi);
        return rows;
    }
}
