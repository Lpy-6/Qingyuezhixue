package com.qingyue.zhixue.modules.student.service;

import com.alibaba.excel.annotation.ExcelProperty;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import com.baomidou.mybatisplus.core.metadata.IPage;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.qingyue.zhixue.common.constant.AppConstants;
import com.qingyue.zhixue.common.enums.ErrorCode;
import com.qingyue.zhixue.common.exception.BizException;
import com.qingyue.zhixue.common.response.PageResult;
import com.qingyue.zhixue.common.util.PageUtils;
import com.qingyue.zhixue.modules.student.dto.StudentModels;
import com.qingyue.zhixue.modules.student.entity.Student;
import com.qingyue.zhixue.modules.student.mapper.StudentMapper;
import com.qingyue.zhixue.modules.system.annotation.OperationLog;
import com.qingyue.zhixue.modules.system.constant.OperationActions;
import com.qingyue.zhixue.modules.system.dto.BatchOperationResult;
import com.qingyue.zhixue.security.LoginUser;
import com.qingyue.zhixue.security.TokenSessionStore;
import lombok.RequiredArgsConstructor;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * 后台学员管理（A-U01~A-U09）：
 * 列表与详情的学习/面试指标来自作答明细与面试报告聚合（默认排除已删学员，D3-9）；
 * 今日发起流水与剩余配额由 interview_launch_log 推导（结论 96）；
 * 禁用 / 重置密码即时失效该学员全部令牌（结论 85）；删除为逻辑删除并解除身份关联（结论 117）。
 */
@Service
@RequiredArgsConstructor
public class StudentService {

    /** 学员日界统一按上海时区（需求 16.1） */
    private static final ZoneId SHANGHAI = ZoneId.of("Asia/Shanghai");

    /** 批量聚合的 IN 分片大小，避免超长 SQL */
    private static final int AGGREGATE_CHUNK_SIZE = 500;

    /** 连续学习天数的回溯上限（天） */
    private static final int STREAK_LOOKBACK_DAYS = 400;

    /** 重置密码字符集：去掉易混淆字符，便于线下口头告知 */
    private static final String PASSWORD_CHARSET =
            "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";

    private static final DateTimeFormatter DATE_TIME_FORMAT = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    private static final SecureRandom RANDOM = new SecureRandom();

    private final StudentMapper studentMapper;
    private final PasswordEncoder passwordEncoder;
    private final TokenSessionStore sessionStore;

    /** A-U01 学员列表：keyword 同时匹配昵称与手机号 */
    public PageResult<StudentModels.ListItem> page(String keyword, Integer status,
                                                   Long page, Long pageSize) {
        Page<Student> mpPage = studentMapper.selectPage(PageUtils.toPage(page, pageSize),
                buildFilter(keyword, status));
        List<Long> ids = mpPage.getRecords().stream().map(Student::getId).toList();
        Map<Long, PracticeStat> practiceStats = loadPracticeStats(ids);
        Map<Long, Long> interviewCounts = loadInterviewCounts(ids);
        List<StudentModels.ListItem> list = mpPage.getRecords().stream()
                .map(student -> {
                    PracticeStat practice = practiceStats.getOrDefault(student.getId(), PracticeStat.EMPTY);
                    return new StudentModels.ListItem(
                            student.getId(),
                            student.getNickname(),
                            student.getAvatar(),
                            maskMobile(student.getMobile()),
                            student.getStatus(),
                            student.getCreatedAt(),
                            practice.practiceDays(),
                            practice.practiceCount(),
                            interviewCounts.getOrDefault(student.getId(), 0L));
                })
                .toList();
        return new PageResult<>(list, mpPage.getTotal(), mpPage.getCurrent(), mpPage.getSize());
    }

    /** A-U06 详情：资料 + 学习统计 + 今日发起流水 */
    public StudentModels.Detail detail(Long id) {
        Student student = requireStudent(id);
        PracticeStat practice = loadPracticeStats(List.of(id)).getOrDefault(id, PracticeStat.EMPTY);
        long interviewCount = loadInterviewCounts(List.of(id)).getOrDefault(id, 0L);
        long wrongPending = loadWrongQuestionCount(List.of(id)).getOrDefault(id, 0L);
        String subjectName = student.getPreferredSubjectId() == null
                ? null
                : studentMapper.selectSubjectName(student.getPreferredSubjectId());
        StudentModels.ProfileView profile = new StudentModels.ProfileView(
                student.getId(),
                student.getNickname(),
                student.getAvatar(),
                student.getStatus(),
                maskMobile(student.getMobile()),
                student.getEmail(),
                student.getGender(),
                subjectName,
                student.getCreatedAt(),
                student.getLastLoginAt());
        StudentModels.StatsView stats = new StudentModels.StatsView(
                practice.practiceDays(),
                loadLearnedCourseCount(List.of(id)).getOrDefault(id, 0L),
                practice.practiceCount(),
                practice.correctCount(),
                accuracyRate(practice),
                practice.practiceDays(),
                streakDays(id),
                interviewCount,
                wrongPending);
        return new StudentModels.Detail(profile, stats, todayLaunch(id));
    }

    /** A-U07 该学员面试记录（分页） */
    public PageResult<StudentModels.InterviewItem> interviews(Long id, Long page, Long pageSize) {
        requireStudent(id);
        Page<Map<String, Object>> mpPage = PageUtils.toPage(page, pageSize);
        IPage<Map<String, Object>> result = studentMapper.pageInterviews(mpPage, id);
        List<StudentModels.InterviewItem> list = result.getRecords().stream()
                .map(row -> new StudentModels.InterviewItem(
                        toLong(row.get("id")),
                        toLocalDateTime(row.get("startedAt")),
                        toStr(row.get("subjectName")),
                        toStr(row.get("templateName")),
                        toInt(row.get("difficulty")),
                        toInt(row.get("questionCount")),
                        toDouble(row.get("overallScore")),
                        toInt(row.get("scoreMode")),
                        toBoolean(row.get("hasReport"))))
                .toList();
        return new PageResult<>(list, result.getTotal(), result.getCurrent(), result.getSize());
    }

    /** A-U02 启用 / 禁用：禁用后该学员全部令牌即时失效（结论 85） */
    @Transactional
    @OperationLog(action = OperationActions.STATUS_CHANGE, targetType = "student",
            targetName = "#result.nickname()",
            detail = "#result.status() == 1 ? '已启用' : '已禁用，该学员已有会话已全部失效'")
    public StatusChange updateStatus(Long id, Integer status) {
        if (status == null || (status != 0 && status != 1)) {
            throw new BizException(ErrorCode.PARAM_INVALID, "状态取值非法");
        }
        Student student = requireStudent(id);
        studentMapper.update(null, new LambdaUpdateWrapper<Student>()
                .eq(Student::getId, id)
                .set(Student::getStatus, status)
                .set(Student::getUpdatedAt, LocalDateTime.now(ZoneOffset.UTC)));
        if (status == 0) {
            sessionStore.invalidateUser(LoginUser.Domain.PORTAL, id);
        }
        return new StatusChange(student.getNickname(), status);
    }

    /** A-U03 批量启用 / 禁用（逐条结果，部分成功语义） */
    @Transactional
    @OperationLog(action = OperationActions.STATUS_CHANGE, targetType = "student",
            targetName = "'学员批量'", detail = "#result.success() + ' 个成功'")
    public BatchOperationResult batchStatus(List<Long> ids, Integer status) {
        if (status == null || (status != 0 && status != 1)) {
            throw new BizException(ErrorCode.PARAM_INVALID, "状态取值非法");
        }
        List<BatchOperationResult.SkippedItem> skipped = new ArrayList<>();
        int success = 0;
        for (Long id : distinctIds(ids)) {
            Student student = studentMapper.selectById(id);
            if (student == null) {
                skipped.add(new BatchOperationResult.SkippedItem(id, "学员不存在"));
                continue;
            }
            if (status.equals(student.getStatus())) {
                skipped.add(new BatchOperationResult.SkippedItem(id, "状态未变化"));
                continue;
            }
            studentMapper.update(null, new LambdaUpdateWrapper<Student>()
                    .eq(Student::getId, id)
                    .set(Student::getStatus, status)
                    .set(Student::getUpdatedAt, LocalDateTime.now(ZoneOffset.UTC)));
            if (status == 0) {
                sessionStore.invalidateUser(LoginUser.Domain.PORTAL, id);
            }
            success++;
        }
        return new BatchOperationResult(success, skipped);
    }

    /** A-U04 删除学员：逻辑删除 + 解除身份关联，作答与面试明细保留（结论 117） */
    @Transactional
    @OperationLog(action = OperationActions.DELETE, targetType = "student",
            targetName = "#result.nickname()",
            detail = "'手机号释放：' + #result.mobileMasked() + '，作答与面试明细保留'")
    public DeletedStudent delete(Long id) {
        Student student = requireStudent(id);
        Map<String, Object> summary = studentMapper.deleteSummary(id);
        long practiceCount = toLong(summary.get("practiceCount"));
        long interviewCount = toLong(summary.get("interviewCount"));
        softDelete(id);
        return new DeletedStudent(student.getNickname(), maskMobile(student.getMobile()),
                practiceCount, interviewCount);
    }

    /** A-U05 批量删除（逐条结果，部分成功语义） */
    @Transactional
    @OperationLog(action = OperationActions.DELETE, targetType = "student",
            targetName = "'学员批量'", detail = "#result.success() + ' 个成功'")
    public BatchOperationResult batchDelete(List<Long> ids) {
        List<BatchOperationResult.SkippedItem> skipped = new ArrayList<>();
        int success = 0;
        for (Long id : distinctIds(ids)) {
            if (studentMapper.selectById(id) == null) {
                skipped.add(new BatchOperationResult.SkippedItem(id, "学员不存在或已删除"));
                continue;
            }
            softDelete(id);
            success++;
        }
        return new BatchOperationResult(success, skipped);
    }

    /** A-U09 重置密码：服务端生成随机短密码，不得人工输入；明文仅一次返回（结论 116） */
    @Transactional
    @OperationLog(action = OperationActions.RESET_PASSWORD, targetType = "student",
            targetName = "#result.nickname()",
            detail = "'已生成随机短密码，该学员已有会话已全部失效'")
    public PasswordReset resetPassword(Long id) {
        Student student = requireStudent(id);
        String newPassword = randomPassword();
        studentMapper.update(null, new LambdaUpdateWrapper<Student>()
                .eq(Student::getId, id)
                .set(Student::getPasswordHash, passwordEncoder.encode(newPassword))
                .set(Student::getUpdatedAt, LocalDateTime.now(ZoneOffset.UTC)));
        sessionInvalidate(id);
        return new PasswordReset(student.getNickname(), newPassword);
    }

    /** A-U08 导出数据（同步流上限 1 万行，超出提示缩小范围，结论 87） */
    @OperationLog(action = OperationActions.EXPORT, targetType = "student",
            targetName = "'学员列表导出'", detail = "#result.size() + ' 行'")
    public List<ExportRow> buildExportRows(String keyword, Integer status) {
        Page<Student> page = studentMapper.selectPage(new Page<>(1, AppConstants.MAX_EXPORT_ROWS + 1),
                buildFilter(keyword, status));
        if (page.getTotal() > AppConstants.MAX_EXPORT_ROWS) {
            throw new BizException(ErrorCode.PARAM_INVALID,
                    "导出数据超过 " + AppConstants.MAX_EXPORT_ROWS + " 行，请缩小筛选范围后重试");
        }
        List<Student> students = page.getRecords();
        List<Long> ids = students.stream().map(Student::getId).toList();
        Map<Long, PracticeStat> practiceStats = loadPracticeStats(ids);
        Map<Long, Long> interviewCounts = loadInterviewCounts(ids);
        return students.stream()
                .map(student -> {
                    PracticeStat practice = practiceStats.getOrDefault(student.getId(), PracticeStat.EMPTY);
                    return new ExportRow(
                            student.getId(),
                            student.getNickname(),
                            maskMobile(student.getMobile()),
                            student.getStatus() != null && student.getStatus() == 1 ? "已启用" : "已禁用",
                            formatUtc(student.getCreatedAt()),
                            practice.practiceDays(),
                            practice.practiceCount(),
                            interviewCounts.getOrDefault(student.getId(), 0L));
                })
                .toList();
    }

    // ==================== 内部实现 ====================

    private LambdaQueryWrapper<Student> buildFilter(String keyword, Integer status) {
        LambdaQueryWrapper<Student> wrapper = new LambdaQueryWrapper<>();
        if (keyword != null && !keyword.isBlank()) {
            String kw = keyword.trim();
            wrapper.and(w -> w.like(Student::getNickname, kw).or().like(Student::getMobile, kw));
        }
        if (status != null) {
            if (status != 0 && status != 1) {
                throw new BizException(ErrorCode.PARAM_INVALID, "状态取值非法");
            }
            wrapper.eq(Student::getStatus, status);
        }
        wrapper.orderByDesc(Student::getCreatedAt).orderByDesc(Student::getId);
        return wrapper;
    }

    private Student requireStudent(Long id) {
        Student student = studentMapper.selectById(id);
        if (student == null) {
            throw new BizException(ErrorCode.NOT_FOUND, "学员不存在或已删除");
        }
        return student;
    }

    private void softDelete(Long id) {
        studentMapper.softDeleteById(id);
        studentMapper.deleteBindingsByStudentId(id);
        sessionInvalidate(id);
    }

    private void sessionInvalidate(Long id) {
        sessionStore.invalidateUser(LoginUser.Domain.PORTAL, id);
    }

    /** 逐片加载作答聚合，避免超长 IN 与逐行查询 */
    private Map<Long, PracticeStat> loadPracticeStats(List<Long> studentIds) {
        Map<Long, PracticeStat> result = new HashMap<>();
        for (List<Long> chunk : chunks(studentIds)) {
            for (Map<String, Object> row : studentMapper.practiceStats(chunk)) {
                result.put(toLong(row.get("studentId")), new PracticeStat(
                        toLong(row.get("practiceCount")),
                        toLong(row.get("correctCount")),
                        toLong(row.get("practiceDays"))));
            }
        }
        return result;
    }

    private Map<Long, Long> loadInterviewCounts(List<Long> studentIds) {
        Map<Long, Long> result = new HashMap<>();
        for (List<Long> chunk : chunks(studentIds)) {
            for (Map<String, Object> row : studentMapper.interviewCounts(chunk)) {
                result.put(toLong(row.get("studentId")), toLong(row.get("interviewCount")));
            }
        }
        return result;
    }

    private Map<Long, Long> loadLearnedCourseCount(List<Long> studentIds) {
        Map<Long, Long> result = new HashMap<>();
        for (List<Long> chunk : chunks(studentIds)) {
            for (Map<String, Object> row : studentMapper.learnedCourseCounts(chunk)) {
                result.put(toLong(row.get("studentId")), toLong(row.get("learnedCount")));
            }
        }
        return result;
    }

    private Map<Long, Long> loadWrongQuestionCount(List<Long> studentIds) {
        Map<Long, Long> result = new HashMap<>();
        for (List<Long> chunk : chunks(studentIds)) {
            for (Map<String, Object> row : studentMapper.wrongQuestionCounts(chunk)) {
                result.put(toLong(row.get("studentId")), toLong(row.get("wrongCount")));
            }
        }
        return result;
    }

    private List<List<Long>> chunks(List<Long> ids) {
        List<List<Long>> chunks = new ArrayList<>();
        if (ids == null || ids.isEmpty()) {
            return chunks;
        }
        for (int i = 0; i < ids.size(); i += AGGREGATE_CHUNK_SIZE) {
            chunks.add(ids.subList(i, Math.min(i + AGGREGATE_CHUNK_SIZE, ids.size())));
        }
        return chunks;
    }

    /** 连续学习天数：截至昨日连续每日至少一次有效作答（结论 122），今日作答不计入 */
    private long streakDays(Long studentId) {
        List<LocalDate> days = studentMapper.distinctPracticeDays(studentId);
        if (days == null || days.isEmpty()) {
            return 0;
        }
        Set<LocalDate> daySet = new HashSet<>(days);
        LocalDate cursor = LocalDate.now(SHANGHAI).minusDays(1);
        long streak = 0;
        while (streak < STREAK_LOOKBACK_DAYS && daySet.contains(cursor)) {
            streak++;
            cursor = cursor.minusDays(1);
        }
        return streak;
    }

    /** 今日发起流水与剩余配额（由流水推导，Redis 不参与判定） */
    private StudentModels.TodayLaunchView todayLaunch(Long studentId) {
        LocalDate today = LocalDate.now(SHANGHAI);
        List<Map<String, Object>> rows = studentMapper.todayLaunches(studentId, today);
        List<StudentModels.LaunchItem> launches = rows.stream()
                .map(row -> new StudentModels.LaunchItem(
                        toLocalDateTime(row.get("launchedAt")),
                        toStr(row.get("subjectName")),
                        toInt(row.get("difficulty")),
                        toInt(row.get("questionCount")),
                        toInt(row.get("status")),
                        toLocalDateTime(row.get("refundedAt"))))
                .toList();
        // 出题失败已退还（status=3）不占配额
        int launched = (int) launches.stream().filter(item -> item.status() == null || item.status() != 3).count();
        int remaining = Math.max(0, AppConstants.DAILY_INTERVIEW_QUOTA - launched);
        return new StudentModels.TodayLaunchView(launched, remaining,
                AppConstants.DAILY_INTERVIEW_QUOTA, launches);
    }

    /** 正确率按作答次数计算（含重复练习），保留一位小数；无作答返回 null */
    private Double accuracyRate(PracticeStat stat) {
        if (stat.practiceCount() <= 0) {
            return null;
        }
        return BigDecimal.valueOf(stat.correctCount() * 100.0 / stat.practiceCount())
                .setScale(1, java.math.RoundingMode.HALF_UP)
                .doubleValue();
    }

    /** 手机号脱敏：138****8000 */
    private String maskMobile(String mobile) {
        if (mobile == null || mobile.length() != 11) {
            return mobile;
        }
        return mobile.substring(0, 3) + "****" + mobile.substring(7);
    }

    private String randomPassword() {
        StringBuilder builder = new StringBuilder(AppConstants.STUDENT_RESET_PASSWORD_LENGTH);
        for (int i = 0; i < AppConstants.STUDENT_RESET_PASSWORD_LENGTH; i++) {
            builder.append(PASSWORD_CHARSET.charAt(RANDOM.nextInt(PASSWORD_CHARSET.length())));
        }
        return builder.toString();
    }

    private static List<Long> distinctIds(List<Long> ids) {
        return ids == null ? List.of() : ids.stream().distinct().toList();
    }

    private static String formatUtc(LocalDateTime value) {
        return value == null ? "" : value.format(DATE_TIME_FORMAT);
    }

    private static Long toLong(Object value) {
        if (value == null) {
            return 0L;
        }
        if (value instanceof Number number) {
            return number.longValue();
        }
        return Long.valueOf(String.valueOf(value));
    }

    private static Integer toInt(Object value) {
        if (value == null) {
            return null;
        }
        if (value instanceof Number number) {
            return number.intValue();
        }
        return Integer.valueOf(String.valueOf(value));
    }

    private static Double toDouble(Object value) {
        if (value == null) {
            return null;
        }
        if (value instanceof Number number) {
            return number.doubleValue();
        }
        return Double.valueOf(String.valueOf(value));
    }

    private static boolean toBoolean(Object value) {
        if (value == null) {
            return false;
        }
        if (value instanceof Boolean bool) {
            return bool;
        }
        if (value instanceof Number number) {
            return number.intValue() != 0;
        }
        return Boolean.parseBoolean(String.valueOf(value));
    }

    private static String toStr(Object value) {
        return value == null ? null : String.valueOf(value);
    }

    private static LocalDateTime toLocalDateTime(Object value) {
        if (value == null) {
            return null;
        }
        if (value instanceof LocalDateTime dateTime) {
            return dateTime;
        }
        if (value instanceof java.sql.Timestamp timestamp) {
            return timestamp.toLocalDateTime();
        }
        if (value instanceof LocalDate date) {
            return date.atStartOfDay();
        }
        return null;
    }

    /** 作答聚合快照 */
    private record PracticeStat(long practiceCount, long correctCount, long practiceDays) {
        private static final PracticeStat EMPTY = new PracticeStat(0, 0, 0);
    }

    /** 状态变更结果（供操作日志取昵称与动作） */
    public record StatusChange(String nickname, Integer status) {
    }

    /** 删除结果（供操作日志与响应取昵称、脱敏手机号与明细规模） */
    public record DeletedStudent(String nickname, String mobileMasked,
                                 long practiceCount, long interviewCount) {
    }

    /** 重置密码结果：newPassword 仅在本次响应明文返回一次 */
    public record PasswordReset(String nickname, String newPassword) {
    }

    /** A-U08 导出列 */
    public record ExportRow(
            @ExcelProperty("学员ID") Long id,
            @ExcelProperty("昵称") String nickname,
            @ExcelProperty("手机号") String mobile,
            @ExcelProperty("状态") String status,
            @ExcelProperty("注册时间（UTC）") String createdAt,
            @ExcelProperty("学习天数") long learnDays,
            @ExcelProperty("刷题总数") long practiceCount,
            @ExcelProperty("面试场次") long interviewCount
    ) {
    }
}
