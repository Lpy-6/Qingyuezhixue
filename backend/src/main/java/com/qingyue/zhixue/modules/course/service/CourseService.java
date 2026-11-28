package com.qingyue.zhixue.modules.course.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.alibaba.excel.EasyExcel;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.qingyue.zhixue.common.enums.ErrorCode;
import com.qingyue.zhixue.common.exception.BizException;
import com.qingyue.zhixue.common.response.FileItemError;
import com.qingyue.zhixue.common.response.PageResult;
import com.qingyue.zhixue.common.util.PageUtils;
import com.qingyue.zhixue.modules.course.dto.CourseImportModels;
import com.qingyue.zhixue.modules.course.dto.CourseSaveRequest;
import com.qingyue.zhixue.modules.course.dto.CourseStatsView;
import com.qingyue.zhixue.modules.course.dto.CourseView;
import com.qingyue.zhixue.modules.course.entity.Course;
import com.qingyue.zhixue.modules.course.entity.CourseSubject;
import com.qingyue.zhixue.modules.course.mapper.CourseMapper;
import com.qingyue.zhixue.modules.course.mapper.CourseSubjectMapper;
import com.qingyue.zhixue.modules.system.annotation.OperationLog;
import com.qingyue.zhixue.modules.system.constant.OperationActions;
import com.qingyue.zhixue.security.CurrentUserContext;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/**
 * B 站课程库（A-C01~A-C08，权限码在控制器层校验）。
 * 课程独立维护、可被多条路线引用（结论 61）；被引用删除阻断 30007；
 * BV 号由链接服务端解析落库（D4-10）；播放量为人工维护展示字段，录入不收（结论 113）。
 * 2026-11-29 多学科修订（D3-8）：课程可关联多个学科（course_subject 覆盖式维护），
 * subjectIds 首个=主学科（冗余落 course.subject_id），空=「其他学科」兜底；
 * 批量导入改为 Excel 两段式（列：课程名称/所属学科/来源/时长（分钟）/BV号/封面）。
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class CourseService {

    /** B 站视频 BV 号形态（bilibili.com/video/BVxxxx 等） */
    private static final Pattern BVID_PATTERN = Pattern.compile("(BV[0-9A-Za-z]{10})");
    private static final Pattern BVID_EXACT_PATTERN = Pattern.compile("^BV[0-9A-Za-z]{10}$");
    private static final Pattern URL_PATTERN = Pattern.compile("^https?://\\S+$");
    /** B 站图床（hdslb.com）支持 https 且带 Referer 防盗链；落库统一升级 https（显示层配合 no-referrer） */
    private static final Pattern HDSLB_HTTP_PATTERN =
            Pattern.compile("^http://([A-Za-z0-9]+\\.)?hdslb\\.com/");

    /** 导入预览 token：30 分钟、绑定操作人（04 §2.13） */
    private static final String IMPORT_PREVIEW_KEY = "import:preview:course:";
    private static final Duration IMPORT_PREVIEW_TTL = Duration.ofMinutes(30);
    private static final int IMPORT_MAX_ROWS = 1000;
    private static final String SOURCE_BILIBILI_TEXT = "B站";
    private static final String SOURCE_OTHER_TEXT = "其他";
    private static final String OTHER_SUBJECT_LABEL = "其他学科";
    private static final String BILIBILI_LINK_PREFIX = "https://www.bilibili.com/video/";

    private final CourseMapper courseMapper;
    private final CourseSubjectMapper courseSubjectMapper;
    private final StringRedisTemplate redis;
    private final ObjectMapper objectMapper;

    /** A-C01 统计卡：课程总数 / 总时长（分钟，展示层转小时）/ 关联学科数（其他学科不计入）/ 孤课数 */
    public CourseStatsView stats() {
        List<Course> all = courseMapper.selectList(null);
        long totalDuration = all.stream()
                .mapToLong(c -> c.getDurationMinutes() == null ? 0 : c.getDurationMinutes()).sum();
        // 多学科口径：关联表全量学科 + 主学科兜底，去重计数
        Set<Long> linkedSubjects = all.stream()
                .map(Course::getSubjectId).filter(Objects::nonNull).collect(Collectors.toSet());
        for (CourseSubject rel : courseSubjectMapper.selectList(null)) {
            linkedSubjects.add(rel.getSubjectId());
        }
        Set<Long> referencedIds = courseMapper.countRouteReferences().stream()
                .map(row -> ((Number) row.get("courseId")).longValue()).collect(Collectors.toSet());
        long orphanCount = all.stream().filter(c -> !referencedIds.contains(c.getId())).count();
        return new CourseStatsView(all.size(), totalDuration, linkedSubjects.size(), orphanCount);
    }

    /**
     * A-C02 课程分页列表。subjectId=0 表示「其他学科」（subject_id IS NULL）；
     * 多学科口径：任一关联学科命中即计入（course_subject + 主学科兜底）；
     * orphan=true 只看孤课（未被任何路线引用，界面要求见需求 10.5）。
     */
    public PageResult<CourseView> page(String keyword, Long subjectId, Integer source,
                                       Boolean orphan, Long page, Long pageSize) {
        LambdaQueryWrapper<Course> wrapper = new LambdaQueryWrapper<>();
        if (keyword != null && !keyword.isBlank()) {
            wrapper.like(Course::getName, keyword.trim());
        }
        if (subjectId != null) {
            if (subjectId == 0L) {
                wrapper.isNull(Course::getSubjectId);
            } else {
                List<Long> relatedIds = courseSubjectMapper.listCourseIdsBySubject(subjectId);
                wrapper.and(w -> {
                    w.eq(Course::getSubjectId, subjectId);
                    if (!relatedIds.isEmpty()) {
                        w.or().in(Course::getId, relatedIds);
                    }
                });
            }
        }
        if (source != null) {
            wrapper.eq(Course::getSource, source);
        }
        wrapper.orderByDesc(Course::getId);
        Page<Course> mpPage;
        if (Boolean.TRUE.equals(orphan)) {
            mpPage = pageOrphans(PageUtils.toPage(page, pageSize), wrapper);
        } else {
            mpPage = courseMapper.selectPage(PageUtils.toPage(page, pageSize), wrapper);
        }
        return PageUtils.toResult(mpPage, this::toView);
    }

    /** 孤课过滤分页：内存过滤（课程库规模为百级，可接受；A-C08 复用） */
    private Page<Course> pageOrphans(Page<Course> mpPage, LambdaQueryWrapper<Course> wrapper) {
        Set<Long> referencedIds = courseMapper.countRouteReferences().stream()
                .map(row -> ((Number) row.get("courseId")).longValue()).collect(Collectors.toSet());
        List<Course> orphans = courseMapper.selectList(wrapper).stream()
                .filter(c -> !referencedIds.contains(c.getId())).toList();
        Page<Course> result = new Page<>(mpPage.getCurrent(), mpPage.getSize(), orphans.size());
        int from = (int) ((mpPage.getCurrent() - 1) * mpPage.getSize());
        int to = (int) Math.min(from + mpPage.getSize(), orphans.size());
        result.setRecords(from >= orphans.size() ? List.of() : orphans.subList(from, to));
        return result;
    }

    /** A-C03 新增课程；服务端从 link 解析 bvid 落库；subjectIds 首个=主学科 */
    @Transactional
    @OperationLog(action = OperationActions.CREATE, targetType = "course", targetName = "#result.name()")
    public CourseView create(CourseSaveRequest request) {
        String bvid = parseAndValidate(null, request);
        Course course = new Course();
        course.setName(request.getName().trim());
        course.setCoverUrl(normalizeCoverUrl(request.getCoverUrl()));
        course.setDurationMinutes(request.getDurationMinutes());
        course.setSource(request.getSource());
        course.setLink(blankToNull(request.getLink()));
        course.setBvid(bvid);
        course.setPlayCount(0);
        course.setCreatedAt(nowUtc());
        course.setUpdatedAt(nowUtc());
        List<Long> subjectIds = resolveSubjectIds(request.getSubjectIds());
        course.setSubjectId(subjectIds.isEmpty() ? null : subjectIds.get(0));
        courseMapper.insert(course);
        insertSubjectRelations(course.getId(), subjectIds);
        return toView(course);
    }

    /** A-C04 编辑课程（bvid 随 link 重新解析；关联学科覆盖式重建；乐观锁冲突 10004） */
    @Transactional
    @OperationLog(action = OperationActions.UPDATE, targetType = "course", targetName = "#result.name()")
    public CourseView update(Long id, CourseSaveRequest request) {
        Course course = requireCourse(id);
        checkClientVersion(request.getVersion(), course.getVersion());
        String bvid = parseAndValidate(id, request);
        course.setName(request.getName().trim());
        course.setCoverUrl(normalizeCoverUrl(request.getCoverUrl()));
        course.setDurationMinutes(request.getDurationMinutes());
        course.setSource(request.getSource());
        course.setLink(blankToNull(request.getLink()));
        course.setBvid(bvid);
        course.setUpdatedAt(nowUtc());
        List<Long> subjectIds = resolveSubjectIds(request.getSubjectIds());
        course.setSubjectId(subjectIds.isEmpty() ? null : subjectIds.get(0));
        if (courseMapper.updateById(course) == 0) {
            throw new BizException(ErrorCode.CONFLICT);
        }
        courseSubjectMapper.deleteByCourseId(id);
        insertSubjectRelations(id, subjectIds);
        return toView(courseMapper.selectById(id));
    }

    /** A-C05 删除课程：被路线引用阻断 30007（data 携带 routeCount）；关联学科行随删清理 */
    @Transactional
    @OperationLog(action = OperationActions.DELETE, targetType = "course", targetName = "#result.name()")
    public String delete(Long id) {
        Course course = requireCourse(id);
        long routeCount = courseMapper.countRouteReferences().stream()
                .filter(row -> Objects.equals(((Number) row.get("courseId")).longValue(), id))
                .findFirst().map(row -> ((Number) row.get("cnt")).longValue()).orElse(0L);
        if (routeCount > 0) {
            throw BizException.withData(ErrorCode.REFERENCED_NOT_DELETABLE,
                    "课程「" + course.getName() + "」被 " + routeCount + " 条路线引用，不可删除",
                    new RouteReferenceCount(routeCount));
        }
        courseSubjectMapper.deleteByCourseId(id);
        courseMapper.softDeleteById(id);
        return course.getName();
    }

    /** A-C05 阻断响应 data：被引用路线数 */
    public record RouteReferenceCount(long routeCount) {
    }

    // ==================== 批量导入（A-C06/A-C07，Excel 两段式） ====================

    /**
     * A-C06 Excel 两段式①：逐行解析校验。
     * 列：课程名称 / 所属学科（逗号分隔多学科）/ 来源 / 时长（分钟）/ BV号 / 封面。
     * 学科名称未命中词表 → 警告（命中部分保留，全未命中归「其他学科」，结论 65 兜底）；
     * BV 号必填（B 站来源）且批内/库内查重；B 站链接由 BV 号构造。
     */
    public CourseImportModels.PreviewResult importPreview(MultipartFile file) {
        List<CourseImportModels.ExcelRow> rows;
        try {
            rows = EasyExcel.read(file.getInputStream())
                    .head(CourseImportModels.ExcelRow.class)
                    .sheet()
                    .doReadSync();
        } catch (IOException | RuntimeException e) {
            log.warn("课程导入 Excel 解析失败: {}", e.getMessage());
            throw new BizException(ErrorCode.IMPORT_CHECK_FAILED, "Excel 解析失败，请使用导入模板填写");
        }
        if (rows.isEmpty()) {
            throw new BizException(ErrorCode.IMPORT_CHECK_FAILED, "未读取到数据行，请检查表头与数据");
        }
        if (rows.size() > IMPORT_MAX_ROWS) {
            throw new BizException(ErrorCode.IMPORT_CHECK_FAILED,
                    "单次导入上限 " + IMPORT_MAX_ROWS + " 行，当前 " + rows.size() + " 行");
        }

        Map<String, Long> subjectIdByName = new LinkedHashMap<>();
        for (Map<String, Object> row : courseMapper.listSubjectNames()) {
            subjectIdByName.put(String.valueOf(row.get("name")), ((Number) row.get("id")).longValue());
        }
        Set<String> existingBvids = courseMapper.selectList(
                        new LambdaQueryWrapper<Course>().select(Course::getBvid)).stream()
                .map(Course::getBvid).filter(Objects::nonNull).collect(Collectors.toSet());

        List<CourseImportModels.ImportRow> validRows = new ArrayList<>();
        List<FileItemError> invalidRows = new ArrayList<>();
        Set<String> batchBvids = new LinkedHashSet<>();
        for (int i = 0; i < rows.size(); i++) {
            int rowNo = i + 1;
            CourseImportModels.ExcelRow row = rows.get(i);

            String name = trimToNull(row.getName());
            if (name == null) {
                invalidRows.add(new FileItemError(rowNo, "课程名称", "课程名称不能为空"));
                continue;
            }
            Integer duration = parseDuration(trimToNull(row.getDurationMinutes()));
            if (duration == null) {
                invalidRows.add(new FileItemError(rowNo, "时长（分钟）",
                        "时长须为非负整数分钟，实际「" + trimToNull(row.getDurationMinutes()) + "」"));
                continue;
            }
            Integer source = parseSource(trimToNull(row.getSource()));
            if (source == null) {
                invalidRows.add(new FileItemError(rowNo, "来源",
                        "来源须为「" + SOURCE_BILIBILI_TEXT + "」或「" + SOURCE_OTHER_TEXT + "」，实际「"
                                + trimToNull(row.getSource()) + "」"));
                continue;
            }
            String bvid = trimToNull(row.getBvid());
            if (bvid != null) {
                // BV 号区分大小写，不得做大小写归一（如 BV1WWYE6LEzx 的 zx 段）
                if (!BVID_EXACT_PATTERN.matcher(bvid).matches()) {
                    invalidRows.add(new FileItemError(rowNo, "BV号",
                            "BV 号格式须为 BV + 10 位字母数字，实际「" + bvid + "」"));
                    continue;
                }
                if (!batchBvids.add(bvid)) {
                    invalidRows.add(new FileItemError(rowNo, "BV号", "BV 号在导入数据中重复：" + bvid));
                    continue;
                }
                if (existingBvids.contains(bvid)) {
                    invalidRows.add(new FileItemError(rowNo, "BV号",
                            "BV 号已存在于课程库：" + bvid + "（可改用编辑更新）"));
                    continue;
                }
            } else if (source == 1) {
                invalidRows.add(new FileItemError(rowNo, "BV号", SOURCE_BILIBILI_TEXT + "来源的课程必须填写 BV 号"));
                continue;
            }
            String coverUrl = normalizeCoverUrl(trimToNull(row.getCoverUrl()));
            if (coverUrl != null && !URL_PATTERN.matcher(coverUrl).matches()) {
                invalidRows.add(new FileItemError(rowNo, "封面",
                        "封面须为 http(s) URL 或留空，实际「" + coverUrl + "」"));
                continue;
            }

            // 所属学科：逗号分隔多学科；未命中词表的忽略并计警告，全未命中归「其他学科」（结论 65）
            List<Long> subjectIds = new ArrayList<>();
            List<String> subjectNames = new ArrayList<>();
            List<String> unknownNames = new ArrayList<>();
            String subjectsText = trimToNull(row.getSubjects());
            if (subjectsText != null) {
                for (String part : subjectsText.split("[,，;；]")) {
                    String subjectName = trimToNull(part);
                    if (subjectName == null) {
                        continue;
                    }
                    Long subjectId = subjectIdByName.get(subjectName);
                    if (subjectId == null) {
                        unknownNames.add(subjectName);
                    } else if (!subjectIds.contains(subjectId)) {
                        subjectIds.add(subjectId);
                        subjectNames.add(subjectName);
                    }
                }
            }
            String warning = null;
            if (!unknownNames.isEmpty()) {
                warning = "学科「" + String.join("、", unknownNames) + "」未命中词表，已忽略";
            }
            if (subjectIds.isEmpty()) {
                warning = (warning == null ? "" : warning + "；")
                        + "无有效学科，已归入「" + OTHER_SUBJECT_LABEL + "」";
            }

            String link = bvid == null ? null : BILIBILI_LINK_PREFIX + bvid;
            validRows.add(new CourseImportModels.ImportRow(rowNo, name, duration,
                    subjectIds.isEmpty() ? null : subjectIds.get(0),
                    subjectIds, subjectNames, source, bvid, link, coverUrl, warning));
        }

        String token = UUID.randomUUID().toString().replace("-", "");
        try {
            String payload = objectMapper.writeValueAsString(
                    new CourseImportModels.ImportPayload(CurrentUserContext.getUserId(), validRows));
            redis.opsForValue().set(IMPORT_PREVIEW_KEY + token, payload, IMPORT_PREVIEW_TTL);
        } catch (JsonProcessingException e) {
            log.error("课程导入预览序列化失败", e);
            throw new BizException(ErrorCode.INTERNAL_ERROR);
        }
        long warningCount = validRows.stream().filter(r -> r.warning() != null).count();
        return new CourseImportModels.PreviewResult(rows.size(), validRows, warningCount, invalidRows, token);
    }

    /** A-C07 两段式②：单事务全量成功或回滚；token 失效 → 10003 */
    @Transactional
    @OperationLog(action = OperationActions.IMPORT, targetType = "course",
            targetName = "'课程批量导入'", detail = "#result + ' 门课程'")
    public int importConfirm(String previewToken) {
        CourseImportModels.ImportRow[] rows = readPreviewPayload(previewToken);
        int count = 0;
        LocalDateTime now = nowUtc();
        for (CourseImportModels.ImportRow row : rows) {
            if (row.bvid() != null && courseMapper.selectCount(new LambdaQueryWrapper<Course>()
                    .eq(Course::getBvid, row.bvid())) > 0) {
                throw new BizException(ErrorCode.CONFLICT,
                        "第 " + row.row() + " 行 BV 号已存在：「" + row.name() + "」" + row.bvid());
            }
            Course course = new Course();
            course.setName(row.name());
            course.setCoverUrl(normalizeCoverUrl(row.coverUrl()));
            course.setDurationMinutes(row.durationMinutes());
            course.setSubjectId(row.primarySubjectId());
            course.setSource(row.source());
            course.setLink(row.link());
            course.setBvid(row.bvid());
            course.setPlayCount(0);
            course.setCreatedAt(now);
            course.setUpdatedAt(now);
            courseMapper.insert(course);
            insertSubjectRelations(course.getId(), row.subjectIds());
            count++;
        }
        redis.delete(IMPORT_PREVIEW_KEY + previewToken); // 一次性 token，确认后即删
        return count;
    }

    /** A-C08 孤课视图分页（复用 orphan 过滤） */
    public PageResult<CourseView> orphans(Long page, Long pageSize) {
        return page(null, null, null, true, page, pageSize);
    }

    // ==================== 内部方法 ====================

    private Course requireCourse(Long id) {
        Course course = courseMapper.selectById(id);
        if (course == null) {
            throw new BizException(ErrorCode.NOT_FOUND, "课程不存在");
        }
        return course;
    }

    /** 关联学科解析：去重保序，并校验学科存在性 */
    private List<Long> resolveSubjectIds(List<Long> subjectIds) {
        if (subjectIds == null || subjectIds.isEmpty()) {
            return List.of();
        }
        List<Long> distinct = subjectIds.stream().distinct().toList();
        Map<Long, String> subjectNames = loadSubjectNames();
        for (Long subjectId : distinct) {
            if (!subjectNames.containsKey(subjectId)) {
                throw new BizException(ErrorCode.NOT_FOUND, "所选学科不存在");
            }
        }
        return distinct;
    }

    private void insertSubjectRelations(Long courseId, List<Long> subjectIds) {
        LocalDateTime now = nowUtc();
        for (int i = 0; i < subjectIds.size(); i++) {
            CourseSubject relation = new CourseSubject();
            relation.setCourseId(courseId);
            relation.setSubjectId(subjectIds.get(i));
            relation.setSortOrder(i + 1);
            relation.setCreatedAt(now);
            courseSubjectMapper.insert(relation);
        }
    }

    /** link 非空时校验 URL 格式并解析 BV 号；BV 号唯一冲突 → 10004（uk_course_bvid 应用层预检） */
    private String parseAndValidate(Long excludeId, CourseSaveRequest request) {
        String link = blankToNull(request.getLink());
        if (link != null && !URL_PATTERN.matcher(link).matches()) {
            throw new BizException(ErrorCode.PARAM_INVALID, "课程链接须为 http(s) URL");
        }
        String bvid = parseBvid(link);
        if (bvid != null) {
            LambdaQueryWrapper<Course> wrapper = new LambdaQueryWrapper<Course>().eq(Course::getBvid, bvid);
            if (excludeId != null) {
                wrapper.ne(Course::getId, excludeId);
            }
            if (courseMapper.selectCount(wrapper) > 0) {
                throw new BizException(ErrorCode.CONFLICT, "该 BV 号的课程已存在：" + bvid);
            }
        }
        return bvid;
    }

    private String parseBvid(String link) {
        if (link == null || link.isBlank()) {
            return null;
        }
        Matcher matcher = BVID_PATTERN.matcher(link);
        return matcher.find() ? matcher.group(1) : null;
    }

    private Integer parseDuration(String text) {
        if (text == null || !text.matches("\\d+")) {
            return null;
        }
        return Integer.parseInt(text);
    }

    private Integer parseSource(String text) {
        if (SOURCE_BILIBILI_TEXT.equals(text)) {
            return 1;
        }
        if (SOURCE_OTHER_TEXT.equals(text)) {
            return 2;
        }
        return null;
    }

    private CourseView toView(Course course) {
        Map<Long, String> subjectNames = loadSubjectNames();
        List<CourseSubject> relations = courseSubjectMapper.selectList(
                new LambdaQueryWrapper<CourseSubject>()
                        .eq(CourseSubject::getCourseId, course.getId())
                        .orderByAsc(CourseSubject::getSortOrder));
        List<Long> subjectIds = new ArrayList<>();
        List<String> subjectNameList = new ArrayList<>();
        for (CourseSubject relation : relations) {
            subjectIds.add(relation.getSubjectId());
            subjectNameList.add(subjectNames.getOrDefault(relation.getSubjectId(),
                    OTHER_SUBJECT_LABEL));
        }
        // 兼容：无关联行但主学科非空（历史数据兜底）
        if (subjectIds.isEmpty() && course.getSubjectId() != null) {
            subjectIds.add(course.getSubjectId());
            subjectNameList.add(subjectNames.getOrDefault(course.getSubjectId(), OTHER_SUBJECT_LABEL));
        }
        List<String> refs = courseMapper.listRouteReferences().stream()
                .filter(row -> ((Number) row.get("courseId")).longValue() == course.getId())
                .map(row -> String.valueOf(row.get("routeName"))).toList();
        Long primaryId = subjectIds.isEmpty() ? null : subjectIds.get(0);
        String primaryName = subjectNameList.isEmpty() ? OTHER_SUBJECT_LABEL : subjectNameList.get(0);
        return new CourseView(course.getId(), course.getName(), course.getCoverUrl(),
                course.getDurationMinutes(), primaryId, primaryName,
                subjectIds, subjectNameList,
                course.getSource(), course.getLink(), course.getBvid(), course.getPlayCount(),
                course.getVersion(), refs.size(), refs, course.getCreatedAt());
    }

    private Map<Long, String> loadSubjectNames() {
        Map<Long, String> names = new HashMap<>();
        for (Map<String, Object> row : courseMapper.listSubjectNames()) {
            names.put(((Number) row.get("id")).longValue(), String.valueOf(row.get("name")));
        }
        return names;
    }

    private CourseImportModels.ImportRow[] readPreviewPayload(String previewToken) {
        String payload = redis.opsForValue().get(IMPORT_PREVIEW_KEY + previewToken);
        if (payload == null) {
            throw new BizException(ErrorCode.NOT_FOUND, "导入预览已失效，请重新解析");
        }
        try {
            CourseImportModels.ImportPayload parsed =
                    objectMapper.readValue(payload, CourseImportModels.ImportPayload.class);
            Long operatorId = CurrentUserContext.getUserId();
            if (parsed.operatorId() == null || !parsed.operatorId().equals(operatorId)) {
                throw new BizException(ErrorCode.NOT_FOUND, "导入预览与当前操作人不匹配");
            }
            return parsed.rows().toArray(new CourseImportModels.ImportRow[0]);
        } catch (JsonProcessingException e) {
            log.error("课程导入预览反序列化失败", e);
            throw new BizException(ErrorCode.NOT_FOUND, "导入预览数据损坏，请重新解析");
        }
    }

    private String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    /** B 站图床 http 链接升级 https（其余域名不动，避免盲目升级不可达）；空串归一 NULL */
    private String normalizeCoverUrl(String coverUrl) {
        String url = blankToNull(coverUrl);
        if (url == null) {
            return null;
        }
        return HDSLB_HTTP_PATTERN.matcher(url).replaceFirst("https://$1hdslb.com/");
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private LocalDateTime nowUtc() {
        return LocalDateTime.now(ZoneOffset.UTC);
    }

    private void checkClientVersion(Integer clientVersion, Integer currentVersion) {
        if (clientVersion != null && currentVersion != null && !clientVersion.equals(currentVersion)) {
            throw new BizException(ErrorCode.CONFLICT);
        }
    }
}
