package com.qingyue.zhixue.modules.question.service;

import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.baomidou.mybatisplus.core.conditions.update.LambdaUpdateWrapper;
import com.baomidou.mybatisplus.extension.plugins.pagination.Page;
import com.alibaba.excel.EasyExcel;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.qingyue.zhixue.common.enums.ErrorCode;
import com.qingyue.zhixue.common.exception.BizException;
import com.qingyue.zhixue.common.response.FileItemError;
import com.qingyue.zhixue.common.response.PageResult;
import com.qingyue.zhixue.common.util.PageUtils;
import com.qingyue.zhixue.modules.question.dto.QuestionImportModels;
import com.qingyue.zhixue.modules.question.dto.QuestionOperationRequests;
import com.qingyue.zhixue.modules.question.dto.QuestionSaveRequest;
import com.qingyue.zhixue.modules.question.dto.QuestionViews;
import com.qingyue.zhixue.modules.question.entity.Question;
import com.qingyue.zhixue.modules.question.entity.QuestionKnowledge;
import com.qingyue.zhixue.modules.question.entity.QuestionOption;
import com.qingyue.zhixue.modules.question.mapper.QuestionKnowledgeMapper;
import com.qingyue.zhixue.modules.question.mapper.QuestionMapper;
import com.qingyue.zhixue.modules.question.mapper.QuestionOptionMapper;
import com.qingyue.zhixue.modules.system.annotation.OperationLog;
import com.qingyue.zhixue.modules.system.constant.OperationActions;
import com.qingyue.zhixue.modules.system.dto.BatchOperationResult;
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
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.function.Consumer;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/**
 * 题库管理（A-Q01~A-Q15 + A-K05 批量设知识点，权限码在控制器层校验）。
 * 五状态审核流（结论 108，流转矩阵见 04 附录 D）；被作答过的题删除阻断（结论 101）；
 * 编辑=选项/知识点覆盖式重建；答题统计由 practice_record 聚合（排除已删学员 D3-9）。
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class QuestionService {

    private static final int TYPE_SINGLE = 1;
    private static final int TYPE_MULTIPLE = 2;
    private static final int TYPE_JUDGE = 3;
    private static final int TYPE_ESSAY = 4;
    private static final int STATUS_PUBLISHED = 1;
    private static final int STATUS_OFFLINE = 2;
    private static final int STATUS_PENDING = 3;
    private static final int STATUS_REJECTED = 5;
    private static final int DIFFICULTY_DEFAULT = 2;

    private static final int IMPORT_MAX_ROWS = 500;
    private static final long EXPORT_MAX_ROWS = 10000;
    private static final String IMPORT_PREVIEW_KEY = "import:preview:question:";
    /** 导入表头别名归一：同义列名兼容（题干→题目、分类→阶段、题型→类型） */
    private static final Map<String, String> IMPORT_HEADER_ALIASES = Map.of(
            "题干", "题目",
            "分类", "阶段",
            "题型", "类型",
            "评分点", "得分点");
    private static final Duration IMPORT_PREVIEW_TTL = Duration.ofMinutes(30);

    private static final Pattern OPTION_KEY_PATTERN = Pattern.compile("^[A-H]$");
    private static final Pattern KNOWLEDGE_SPLIT_PATTERN = Pattern.compile("[,，;；]");
    private static final Set<String> JUDGE_TRUE = Set.of("正确", "对", "是", "1", "T", "TRUE", "true");
    private static final Set<String> JUDGE_FALSE = Set.of("错误", "错", "否", "0", "F", "FALSE", "false");
    private static final Pattern SCORING_SPLIT_PATTERN = Pattern.compile("[\\r\\n;；|｜]+");

    private final QuestionMapper questionMapper;
    private final QuestionOptionMapper questionOptionMapper;
    private final QuestionKnowledgeMapper questionKnowledgeMapper;
    private final StringRedisTemplate redis;
    private final ObjectMapper objectMapper;

    // ==================== A-Q01~A-Q03 查询 ====================

    /** A-Q01 统计卡 7：题目总数 / 已上架 / 待审核 / 单选 / 多选 / 判断 / 简答 */
    public QuestionViews.StatsView stats() {
        Map<Integer, Long> byStatus = toIntCountMap(questionMapper.countByStatus(), "status");
        Map<Integer, Long> byType = toIntCountMap(questionMapper.countByType(), "type");
        return new QuestionViews.StatsView(
                byStatus.values().stream().mapToLong(Long::longValue).sum(),
                byStatus.getOrDefault(STATUS_PUBLISHED, 0L),
                byStatus.getOrDefault(STATUS_PENDING, 0L),
                byType.getOrDefault(TYPE_SINGLE, 0L),
                byType.getOrDefault(TYPE_MULTIPLE, 0L),
                byType.getOrDefault(TYPE_JUDGE, 0L),
                byType.getOrDefault(TYPE_ESSAY, 0L));
    }

    /** A-Q02 分页列表：keyword 题干模糊；阶段下拉按学科分组由前端组织（本接口返回 stageId） */
    public PageResult<QuestionViews.ListItem> page(String keyword, Long subjectId, Long stageId,
                                                   Integer type, Integer difficulty, Integer status,
                                                   Long page, Long pageSize) {
        LambdaQueryWrapper<Question> wrapper = new LambdaQueryWrapper<>();
        if (keyword != null && !keyword.isBlank()) {
            wrapper.like(Question::getContent, keyword.trim());
        }
        if (stageId != null) {
            wrapper.eq(Question::getStageId, stageId);
        } else if (subjectId != null) {
            List<Long> subjectStageIds = stageInfoMap().values().stream()
                    .filter(info -> info.subjectId() == subjectId.longValue())
                    .map(StageInfo::stageId).toList();
            if (subjectStageIds.isEmpty()) {
                return new PageResult<>(List.of(), 0, 1, PageUtils.DEFAULT_PAGE_SIZE);
            }
            wrapper.in(Question::getStageId, subjectStageIds);
        }
        if (type != null) {
            wrapper.eq(Question::getType, type);
        }
        if (difficulty != null) {
            wrapper.eq(Question::getDifficulty, difficulty);
        }
        if (status != null) {
            wrapper.eq(Question::getStatus, status);
        }
        wrapper.orderByDesc(Question::getId);
        Page<Question> mpPage = questionMapper.selectPage(PageUtils.toPage(page, pageSize), wrapper);
        Map<Long, StageInfo> stages = stageInfoMap();
        return PageUtils.toResult(mpPage, question -> {
            StageInfo stage = stages.get(question.getStageId());
            return new QuestionViews.ListItem(question.getId(), question.getContent(),
                    question.getStageId(),
                    stage == null ? null : stage.stageName(),
                    stage == null ? null : stage.subjectName(),
                    question.getType(), question.getDifficulty(), question.getStatus(),
                    question.getTags(), question.getCreatedAt());
        });
    }

    /** A-Q03 详情：题干/选项/答案/解析/得分点/知识点/驳回原因 + 答题统计（附分子分母） */
    public QuestionViews.Detail detail(Long id) {
        Question question = requireQuestion(id);
        List<QuestionViews.OptionItem> options = questionOptionMapper.selectList(
                        new LambdaQueryWrapper<QuestionOption>()
                                .eq(QuestionOption::getQuestionId, id)
                                .orderByAsc(QuestionOption::getSortOrder)).stream()
                .map(opt -> new QuestionViews.OptionItem(opt.getOptionKey(), opt.getOptionText(),
                        opt.getIsCorrect()))
                .toList();
        Map<Long, StageInfo> stages = stageInfoMap();
        StageInfo stage = stages.get(question.getStageId());

        List<Long> ids = List.of(id);
        List<QuestionViews.KnowledgeNodeRef> knowledgeNodes = questionKnowledgeMapper
                .listKnowledgeByQuestionIds(ids).stream()
                .map(row -> new QuestionViews.KnowledgeNodeRef(
                        ((Number) row.get("nodeId")).longValue(),
                        (String) row.get("name"),
                        row.get("parentId") == null ? null : ((Number) row.get("parentId")).longValue(),
                        (String) row.get("parentName")))
                .toList();

        long answerCount = questionMapper.countAnswered(id);
        long correctCount = questionMapper.countCorrect(id);
        Double accuracyRate = answerCount == 0 ? null : round2(correctCount * 100.0 / answerCount);

        return new QuestionViews.Detail(question.getId(), question.getStageId(),
                stage == null ? null : stage.stageName(),
                stage == null ? null : stage.subjectName(),
                question.getType(), question.getDifficulty(), question.getContent(),
                options, assembleCorrectAnswer(question, options), question.getAnswer(),
                question.getScoringPoints(), question.getAnalysis(), question.getTags(),
                knowledgeNodes, question.getStatus(), question.getRejectReason(), question.getVersion(),
                new QuestionViews.AnswerStats(answerCount, correctCount, accuracyRate));
    }

    // ==================== A-Q04~A-Q09 单题维护与状态流 ====================

    /** A-Q04 新增题目：初始状态=3 待审核（结论 108） */
    @Transactional
    @OperationLog(action = OperationActions.CREATE, targetType = "question", targetName = "#result.id()")
    public QuestionViews.Detail create(QuestionSaveRequest request) {
        StageInfo stage = requireStage(request.getStageId());
        int type = requireType(request.getType());
        validateQuestionBody(type, request.getOptions(), request.getAnswer(),
                request.getScoringPoints(), request.getDifficulty() == null ? DIFFICULTY_DEFAULT
                        : request.getDifficulty());
        List<Long> knowledgeNodeIds = validateKnowledgeNodes(stage.subjectId(),
                request.getKnowledgeNodeIds());

        Question question = new Question();
        question.setStageId(stage.stageId());
        question.setType(type);
        question.setDifficulty(request.getDifficulty() == null ? DIFFICULTY_DEFAULT : request.getDifficulty());
        question.setContent(request.getContent().trim());
        question.setAnswer(normalizeAnswer(type, request.getAnswer()));
        question.setScoringPoints(type == TYPE_ESSAY ? request.getScoringPoints() : null);
        question.setAnalysis(blankToNull(request.getAnalysis()));
        question.setTags(blankToNull(request.getTags()));
        question.setStatus(STATUS_PENDING);
        question.setCreatedAt(nowUtc());
        question.setUpdatedAt(nowUtc());
        questionMapper.insert(question);
        insertOptions(question.getId(), type, request.getOptions());
        insertKnowledge(question.getId(), knowledgeNodeIds);
        return detail(question.getId());
    }

    /** A-Q05 编辑题目：状态保持原状态；选项/知识点覆盖式重建；乐观锁冲突 10004 */
    @Transactional
    @OperationLog(action = OperationActions.UPDATE, targetType = "question", targetName = "#id")
    public QuestionViews.Detail update(Long id, QuestionSaveRequest request) {
        Question question = requireQuestion(id);
        requireClientVersion(request.getVersion(), question.getVersion());
        StageInfo stage = requireStage(request.getStageId());
        int type = requireType(request.getType());
        int difficulty = request.getDifficulty() == null ? DIFFICULTY_DEFAULT : request.getDifficulty();
        validateQuestionBody(type, request.getOptions(), request.getAnswer(),
                request.getScoringPoints(), difficulty);
        List<Long> knowledgeNodeIds = validateKnowledgeNodes(stage.subjectId(),
                request.getKnowledgeNodeIds());

        updateGuarded(id, question.getVersion(), wrapper -> {
            wrapper.set(Question::getStageId, stage.stageId())
                    .set(Question::getType, type)
                    .set(Question::getDifficulty, difficulty)
                    .set(Question::getContent, request.getContent().trim())
                    .set(Question::getAnswer, normalizeAnswer(type, request.getAnswer()))
                    .set(Question::getScoringPoints, type == TYPE_ESSAY ? request.getScoringPoints() : null)
                    .set(Question::getAnalysis, blankToNull(request.getAnalysis()))
                    .set(Question::getTags, blankToNull(request.getTags()));
            // 编辑后状态保持原状态（04 A-Q05），不触碰 status / reject_reason
        });
        // 覆盖式重建选项与知识点关联
        questionOptionMapper.deleteByQuestionId(id);
        insertOptions(id, type, request.getOptions());
        questionKnowledgeMapper.deleteByQuestionId(id);
        insertKnowledge(id, knowledgeNodeIds);
        return detail(id);
    }

    /** A-Q06 删除题目：被作答过阻断 30007（提示改用下架，结论 101）；未被作答 → 逻辑删除 */
    @Transactional
    @OperationLog(action = OperationActions.DELETE, targetType = "question", targetName = "#result.id()")
    public Long delete(Long id) {
        Question question = requireQuestion(id);
        long answered = questionMapper.countAnswered(id);
        if (answered > 0) {
            throw BizException.withData(ErrorCode.REFERENCED_NOT_DELETABLE,
                    "该题已被作答 " + answered + " 次，不可删除，请改用「下架」",
                    new AnsweredCount(answered));
        }
        questionMapper.softDeleteById(id);
        return question.getId();
    }

    /** A-Q06 阻断响应 data：作答次数 */
    public record AnsweredCount(long answerCount) {
    }

    /** A-Q07 审核：通过 → 已上架（清驳回原因）；不通过 → 已驳回（原因必填） */
    @Transactional
    @OperationLog(action = OperationActions.AUDIT, targetType = "question",
            targetName = "#id", detail = "#request.pass ? '审核通过' : '审核不通过'")
    public void audit(Long id, QuestionOperationRequests.AuditRequest request) {
        Question question = requireQuestion(id);
        if (question.getStatus() != STATUS_PENDING) {
            throw new BizException(ErrorCode.STATE_TRANSITION_NOT_ALLOWED,
                    "仅待审核题目可审核（当前状态码 " + question.getStatus() + "）");
        }
        if (Boolean.TRUE.equals(request.getPass())) {
            transition(id, question.getVersion(), STATUS_PUBLISHED, null);
        } else {
            if (request.getRejectReason() == null || request.getRejectReason().isBlank()) {
                throw new BizException(ErrorCode.PARAM_INVALID, "驳回原因必填");
            }
            transition(id, question.getVersion(), STATUS_REJECTED, request.getRejectReason().trim());
        }
    }

    /** A-Q08 上架/下架：已下架→重新上架→待审核；非法流转 30006（附录 D） */
    @Transactional
    @OperationLog(action = OperationActions.STATUS_CHANGE, targetType = "question",
            targetName = "#id", detail = "'动作：' + #request.action")
    public void statusAction(Long id, QuestionOperationRequests.StatusActionRequest request) {
        Question question = requireQuestion(id);
        String action = request.getAction();
        if ("off".equals(action)) {
            if (question.getStatus() != STATUS_PUBLISHED) {
                throw new BizException(ErrorCode.STATE_TRANSITION_NOT_ALLOWED, "仅已上架题目可下架");
            }
            transition(id, question.getVersion(), STATUS_OFFLINE, null);
        } else if ("on".equals(action)) {
            if (question.getStatus() != STATUS_OFFLINE) {
                throw new BizException(ErrorCode.STATE_TRANSITION_NOT_ALLOWED, "仅已下架题目可重新上架");
            }
            transition(id, question.getVersion(), STATUS_PENDING, null);
        } else {
            throw new BizException(ErrorCode.PARAM_INVALID, "action 取值须为 on 或 off");
        }
    }

    /** A-Q09 重新提交：已驳回 → 待审核（清驳回原因） */
    @Transactional
    @OperationLog(action = OperationActions.STATUS_CHANGE, targetType = "question",
            targetName = "#id", detail = "'重新提交审核'")
    public void resubmit(Long id) {
        Question question = requireQuestion(id);
        if (question.getStatus() != STATUS_REJECTED) {
            throw new BizException(ErrorCode.STATE_TRANSITION_NOT_ALLOWED, "仅已驳回题目可重新提交");
        }
        transition(id, question.getVersion(), STATUS_PENDING, null);
    }

    // ==================== A-Q10~A-Q11 批量 ====================

    /** A-Q10 批量上架/下架：全量校验，任一非法流转 → 30006 整体不执行 */
    @Transactional
    @OperationLog(action = OperationActions.STATUS_CHANGE, targetType = "question",
            targetName = "'题目批量'", detail = "'动作：' + #request.action + '，' + #request.ids.size() + ' 道'")
    public void batchStatus(QuestionOperationRequests.BatchStatusRequest request) {
        String action = request.getAction();
        if (!"on".equals(action) && !"off".equals(action)) {
            throw new BizException(ErrorCode.PARAM_INVALID, "action 取值须为 on 或 off");
        }
        List<Question> questions = questionMapper.selectBatchIds(request.getIds());
        if (questions.size() != new LinkedHashSet<>(request.getIds()).size()) {
            throw new BizException(ErrorCode.NOT_FOUND, "存在无效题目 id，请刷新后重试");
        }
        List<String> violations = new ArrayList<>();
        for (Question question : questions) {
            boolean allowed = "off".equals(action)
                    ? question.getStatus() == STATUS_PUBLISHED
                    : question.getStatus() == STATUS_OFFLINE;
            if (!allowed) {
                violations.add("题目 " + question.getId() + "（当前状态码 " + question.getStatus() + "）");
            }
        }
        if (!violations.isEmpty()) {
            throw new BizException(ErrorCode.STATE_TRANSITION_NOT_ALLOWED,
                    "以下题目状态流转不允许：" + String.join("；", violations));
        }
        int target = "off".equals(action) ? STATUS_OFFLINE : STATUS_PENDING;
        for (Question question : questions) {
            transition(question.getId(), question.getVersion(), target, null);
        }
    }

    /** A-Q11 批量删除：部分成功语义（被作答的逐条失败，结论 101/118） */
    @Transactional
    @OperationLog(action = OperationActions.DELETE, targetType = "question",
            targetName = "'题目批量删除'", detail = "#result.success() + ' 道成功'")
    public BatchOperationResult batchDelete(QuestionOperationRequests.BatchDeleteRequest request) {
        List<Long> ids = request.getIds().stream().distinct().toList();
        Map<Long, Long> answeredMap = questionMapper.countAnsweredBatch(ids).stream()
                .collect(Collectors.toMap(row -> ((Number) row.get("questionId")).longValue(),
                        row -> ((Number) row.get("cnt")).longValue()));
        List<BatchOperationResult.SkippedItem> skipped = new ArrayList<>();
        int success = 0;
        for (Long id : ids) {
            Question question = questionMapper.selectById(id);
            if (question == null) {
                skipped.add(new BatchOperationResult.SkippedItem(id, "题目不存在"));
                continue;
            }
            long answered = answeredMap.getOrDefault(id, 0L);
            if (answered > 0) {
                skipped.add(new BatchOperationResult.SkippedItem(id, "已被作答 " + answered + " 次，请改用下架"));
                continue;
            }
            questionMapper.softDeleteById(id);
            success++;
        }
        return new BatchOperationResult(success, skipped);
    }

    // ==================== A-K05 批量设知识点 ====================

    /** A-K05 题目批量设知识点：覆盖式重建每题 question_knowledge（10.9） */
    @Transactional
    @OperationLog(action = OperationActions.UPDATE, targetType = "question",
            targetName = "'题目批量设知识点'", detail = "#request.questionIds.size() + ' 道'")
    public void batchKnowledge(QuestionOperationRequests.BatchKnowledgeRequest request) {
        List<Long> nodeIds = request.getKnowledgeNodeIds().stream().distinct().toList();
        List<Map<String, Object>> nodes = questionKnowledgeMapper.listNodeInfo(nodeIds);
        if (nodes.size() != nodeIds.size()) {
            throw new BizException(ErrorCode.NOT_FOUND, "存在无效知识点 id");
        }
        Long nodeSubjectId = ((Number) nodes.get(0).get("subjectId")).longValue();
        boolean allEnabled = nodes.stream().allMatch(n -> ((Number) n.get("status")).intValue() == 1);
        boolean sameSubject = nodes.stream().allMatch(
                n -> ((Number) n.get("subjectId")).longValue() == nodeSubjectId);
        if (!sameSubject) {
            throw new BizException(ErrorCode.PARAM_INVALID, "知识点须属同一学科");
        }
        if (!allEnabled) {
            throw new BizException(ErrorCode.PARAM_INVALID, "存在已停用知识点，停用节点不参与新录入");
        }

        List<Question> questions = questionMapper.selectBatchIds(request.getQuestionIds());
        if (questions.size() != new LinkedHashSet<>(request.getQuestionIds()).size()) {
            throw new BizException(ErrorCode.NOT_FOUND, "存在无效题目 id，请刷新后重试");
        }
        Map<Long, StageInfo> stages = stageInfoMap();
        for (Question question : questions) {
            StageInfo stage = stages.get(question.getStageId());
            if (stage == null || stage.subjectId() != nodeSubjectId.longValue()) {
                throw new BizException(ErrorCode.PARAM_INVALID, "题目 " + question.getId()
                        + " 与所选知识点不属于同一学科");
            }
        }
        questionKnowledgeMapper.deleteByQuestionIds(List.copyOf(new LinkedHashSet<>(request.getQuestionIds())));
        for (Question question : questions) {
            insertKnowledge(question.getId(), nodeIds);
        }
    }

    // ==================== A-Q12~A-Q15 导入导出 ====================

    /** A-Q12 Excel 导入两段式①：逐行校验（30005 + fileErrors）；成功 → 预览摘要 + token */
    @Transactional(readOnly = true)
    public QuestionImportModels.PreviewResult importPreview(MultipartFile file) {
        List<QuestionImportModels.ExcelRow> rows = readImportRows(file);
        if (rows.isEmpty()) {
            throw new BizException(ErrorCode.IMPORT_CHECK_FAILED, "未读取到数据行，请检查表头与数据");
        }
        if (rows.size() > IMPORT_MAX_ROWS) {
            throw new BizException(ErrorCode.IMPORT_CHECK_FAILED,
                    "单次导入上限 " + IMPORT_MAX_ROWS + " 行，当前 " + rows.size() + " 行");
        }
        Map<Long, StageInfo> stages = stageInfoMap();
        Map<String, List<StageInfo>> stagesByName = stages.values().stream()
                .collect(Collectors.groupingBy(StageInfo::stageName));
        // 知识点节点全量（受控树规模有限，一次装载用于名称→节点映射与同学科校验）
        Map<Long, Map<String, Object>> nodesById = questionKnowledgeMapper.listAllNodeInfo().stream()
                .collect(Collectors.toMap(row -> ((Number) row.get("id")).longValue(), n -> n, (a, b) -> a));

        List<QuestionImportModels.ImportRow> validRows = new ArrayList<>();
        List<FileItemError> invalidRows = new ArrayList<>();
        for (int i = 0; i < rows.size(); i++) {
            int rowNo = i + 1;
            QuestionImportModels.ExcelRow row = rows.get(i);
            FileItemError error = null;

            String content = trimToNull(row.getContent());
            if (content == null) {
                error = new FileItemError(rowNo, "题目", "题干不能为空");
            }
            Integer type = parseTypeName(row.getType());
            if (error == null && type == null) {
                error = new FileItemError(rowNo, "类型", "类型须为 单选/多选/判断/简答，实际「"
                        + trimToNull(row.getType()) + "」");
            }
            Integer difficulty = parseDifficultyName(row.getDifficulty());
            if (error == null && row.getDifficulty() != null && !row.getDifficulty().isBlank()
                    && difficulty == null) {
                error = new FileItemError(rowNo, "难度", "难度须为 简单/中等/困难");
            }
            StageInfo stage = null;
            if (error == null) {
                String stageName = trimToNull(row.getStage());
                if (stageName == null) {
                    error = new FileItemError(rowNo, "阶段", "阶段不能为空");
                } else {
                    List<StageInfo> matched = stagesByName.getOrDefault(stageName, List.of());
                    if (matched.isEmpty()) {
                        error = new FileItemError(rowNo, "阶段", "阶段「" + stageName + "」不存在，请先在学科管理创建");
                    } else if (matched.size() > 1) {
                        error = new FileItemError(rowNo, "阶段", "阶段名「" + stageName
                                + "」在多个学科下重名，请改在页面录入");
                    } else {
                        stage = matched.get(0);
                    }
                }
            }
            List<String> scoringPoints = null;
            if (error == null && type == TYPE_ESSAY) {
                // 简答：参考答案必填，得分点 ≥2（与页面录入同一规则，结论 34）
                if (trimToNull(row.getCorrectAnswer()) == null) {
                    error = new FileItemError(rowNo, "正确答案", "简答题须填写参考答案");
                } else {
                    scoringPoints = parseScoringPoints(row.getScoringPoints());
                    if (scoringPoints.size() < 2) {
                        error = new FileItemError(rowNo, "得分点", "简答题得分点至少 2 个（换行或；分隔）");
                    }
                }
            }
            List<QuestionImportModels.OptionPayload> options = null;
            if (error == null && (type == TYPE_SINGLE || type == TYPE_MULTIPLE)) {
                options = parseExcelOptions(row, type);
                if (options == null) {
                    error = new FileItemError(rowNo, "选项", "选择题至少 2 个非空选项且至少 2 个（多选）正确项");
                }
            }
            String answer = null;
            if (error == null && type == TYPE_JUDGE) {
                answer = normalizeJudgeAnswer(row.getCorrectAnswer());
                if (answer == null) {
                    error = new FileItemError(rowNo, "正确答案", "判断题正确答案须为「正确」或「错误」");
                }
            }
            if (error == null && type == TYPE_ESSAY) {
                answer = trimToNull(row.getCorrectAnswer());
            }
            List<Long> nodeIds = null;
            if (error == null) {
                KnowledgeParse kp = parseKnowledgeNodes(row.getKnowledgePoints(), stage, nodesById);
                if (kp.error() != null) {
                    error = new FileItemError(rowNo, "知识点", kp.error());
                } else {
                    nodeIds = kp.nodeIds();
                }
            }

            if (error != null) {
                invalidRows.add(error);
                continue;
            }
            validRows.add(new QuestionImportModels.ImportRow(rowNo, stage.stageId(), stage.stageName(),
                    type, difficulty == null ? DIFFICULTY_DEFAULT : difficulty, content, options,
                    answer, trimToNull(row.getAnalysis()), nodeIds, scoringPoints));
        }

        String token = UUID.randomUUID().toString().replace("-", "");
        savePreviewPayload(validRows, token);
        return new QuestionImportModels.PreviewResult(rows.size(), validRows.size(), invalidRows.size(),
                validRows, invalidRows, token);
    }

    /**
     * A-Q12 读取原始行并按别名归一表头映射为 ExcelRow。
     * 无 head 模式读出全表：首行表头去空白后归一同义列名，再按列号映射；
     * 模板外多余列（如选项E/F）自然忽略；行号语义与原 head 映射一致（数据行从 1 计）。
     */
    private List<QuestionImportModels.ExcelRow> readImportRows(MultipartFile file) {
        List<Map<Integer, String>> rawRows;
        try {
            rawRows = EasyExcel.read(file.getInputStream()).sheet().headRowNumber(0).doReadSync();
        } catch (IOException | RuntimeException e) {
            log.warn("题库导入 Excel 解析失败: {}", e.getMessage());
            throw new BizException(ErrorCode.IMPORT_CHECK_FAILED, "Excel 解析失败，请使用导入模板填写");
        }
        if (rawRows.isEmpty()) {
            throw new BizException(ErrorCode.IMPORT_CHECK_FAILED, "未读取到数据行，请检查表头与数据");
        }
        Map<String, Integer> columnIndexes = new HashMap<>();
        for (Map.Entry<Integer, String> entry : rawRows.get(0).entrySet()) {
            String name = normalizeImportHeader(entry.getValue());
            if (!name.isEmpty()) {
                columnIndexes.putIfAbsent(name, entry.getKey());
            }
        }
        List<String> missing = List.of("题目", "阶段", "类型").stream()
                .filter(column -> !columnIndexes.containsKey(column)).toList();
        if (!missing.isEmpty()) {
            throw new BizException(ErrorCode.IMPORT_CHECK_FAILED,
                    "缺少必需列：" + String.join("、", missing) + "（题干/分类/题型 可作同义列名）");
        }
        List<QuestionImportModels.ExcelRow> rows = new ArrayList<>();
        for (int i = 1; i < rawRows.size(); i++) {
            Map<Integer, String> raw = rawRows.get(i);
            QuestionImportModels.ExcelRow row = new QuestionImportModels.ExcelRow();
            row.setContent(importCell(raw, columnIndexes, "题目"));
            row.setStage(importCell(raw, columnIndexes, "阶段"));
            row.setType(importCell(raw, columnIndexes, "类型"));
            row.setDifficulty(importCell(raw, columnIndexes, "难度"));
            row.setOptionA(importCell(raw, columnIndexes, "选项A"));
            row.setOptionB(importCell(raw, columnIndexes, "选项B"));
            row.setOptionC(importCell(raw, columnIndexes, "选项C"));
            row.setOptionD(importCell(raw, columnIndexes, "选项D"));
            row.setCorrectAnswer(importCell(raw, columnIndexes, "正确答案"));
            row.setAnalysis(importCell(raw, columnIndexes, "解析"));
            row.setScoringPoints(importCell(raw, columnIndexes, "得分点"));
            row.setKnowledgePoints(importCell(raw, columnIndexes, "知识点"));
            rows.add(row);
        }
        return rows;
    }

    /** 表头归一：去全部空白（含全角空格）后套用别名映射 */
    private static String normalizeImportHeader(String raw) {
        if (raw == null) {
            return "";
        }
        String name = raw.replaceAll("[\\s\\u3000]+", "");
        return IMPORT_HEADER_ALIASES.getOrDefault(name, name);
    }

    /** 得分点解析：换行、分号或竖线分隔；去空去重，最多保留 10 个 */
    private static List<String> parseScoringPoints(String text) {
        if (text == null || text.isBlank()) {
            return List.of();
        }
        return SCORING_SPLIT_PATTERN.splitAsStream(text)
                .map(String::trim)
                .filter(part -> !part.isEmpty())
                .distinct()
                .limit(10)
                .toList();
    }

    /** 按标准列名取单元格；空白视为空 */
    private static String importCell(Map<Integer, String> raw, Map<String, Integer> columnIndexes, String column) {
        Integer index = columnIndexes.get(column);
        if (index == null) {
            return null;
        }
        String value = raw.get(index);
        return value == null || value.isBlank() ? null : value.trim();
    }

    /** A-Q13 两段式②：单事务全量成功或回滚（X7）；入库状态=3 待审核；token 失效 → 10003 */
    @Transactional
    @OperationLog(action = OperationActions.IMPORT, targetType = "question",
            targetName = "'题库导入'", detail = "#result + ' 道题目'")
    public int importConfirm(String previewToken) {
        QuestionImportModels.ImportRow[] rows = readPreviewPayload(previewToken);
        if (rows.length == 0) {
            throw new BizException(ErrorCode.IMPORT_CHECK_FAILED, "预览数据为空，请重新解析");
        }
        LocalDateTime now = nowUtc();
        for (QuestionImportModels.ImportRow row : rows) {
            Question question = new Question();
            question.setStageId(row.stageId());
            question.setType(row.type());
            question.setDifficulty(row.difficulty());
            question.setContent(row.content());
            question.setAnswer(row.answer());
            question.setScoringPoints(row.type() == TYPE_ESSAY ? row.scoringPoints() : null);
            question.setAnalysis(row.analysis());
            question.setStatus(STATUS_PENDING);
            question.setCreatedAt(now);
            question.setUpdatedAt(now);
            questionMapper.insert(question);
            if (row.options() != null) {
                for (int i = 0; i < row.options().size(); i++) {
                    QuestionImportModels.OptionPayload payload = row.options().get(i);
                    QuestionOption option = new QuestionOption();
                    option.setQuestionId(question.getId());
                    option.setOptionKey(payload.key());
                    option.setOptionText(payload.text());
                    option.setIsCorrect(payload.isCorrect() ? 1 : 0);
                    option.setSortOrder(i + 1);
                    option.setCreatedAt(now);
                    option.setUpdatedAt(now);
                    questionOptionMapper.insert(option);
                }
            }
            if (row.knowledgeNodeIds() != null) {
                insertKnowledge(question.getId(), row.knowledgeNodeIds());
            }
        }
        deletePreviewToken(previewToken);
        return rows.length;
    }

    // ==================== 内部方法 ====================

    private Question requireQuestion(Long id) {
        Question question = questionMapper.selectById(id);
        if (question == null) {
            throw new BizException(ErrorCode.NOT_FOUND, "题目不存在");
        }
        return question;
    }

    /** 阶段信息（一次查询装配） */
    private record StageInfo(Long stageId, String stageName, Long subjectId, String subjectName) {
    }

    private Map<Long, StageInfo> stageInfoMap() {
        Map<Long, StageInfo> map = new HashMap<>();
        for (Map<String, Object> row : questionMapper.listStageNames()) {
            long stageId = ((Number) row.get("stageId")).longValue();
            map.put(stageId, new StageInfo(stageId, (String) row.get("stageName"),
                    ((Number) row.get("subjectId")).longValue(), (String) row.get("subjectName")));
        }
        return map;
    }

    private StageInfo requireStage(Long stageId) {
        StageInfo stage = stageInfoMap().get(stageId);
        if (stage == null) {
            throw new BizException(ErrorCode.NOT_FOUND, "阶段不存在");
        }
        return stage;
    }

    private int requireType(Integer type) {
        if (type == null || type < TYPE_SINGLE || type > TYPE_ESSAY) {
            throw new BizException(ErrorCode.PARAM_INVALID, "题型取值非法");
        }
        return type;
    }

    /** 题干/选项/答案/得分点组合校验（A-Q04 规则） */
    private void validateQuestionBody(int type, List<QuestionSaveRequest.OptionItem> options,
                                      String answer, List<String> scoringPoints, int difficulty) {
        if (difficulty < 1 || difficulty > 3) {
            throw new BizException(ErrorCode.PARAM_INVALID, "难度取值非法");
        }
        if (type == TYPE_SINGLE || type == TYPE_MULTIPLE) {
            if (options == null || options.size() < 2) {
                throw new BizException(ErrorCode.PARAM_INVALID, "选择题至少需要 2 个选项");
            }
            Set<String> keys = new LinkedHashSet<>();
            long correctCount = 0;
            for (QuestionSaveRequest.OptionItem option : options) {
                String key = option.getKey() == null ? "" : option.getKey().trim().toUpperCase();
                if (!OPTION_KEY_PATTERN.matcher(key).matches() || !keys.add(key)) {
                    throw new BizException(ErrorCode.PARAM_INVALID, "选项标识须为不重复的 A~H");
                }
                if (option.getIsCorrect() != null && option.getIsCorrect()) {
                    correctCount++;
                }
            }
            if (correctCount == 0) {
                throw new BizException(ErrorCode.PARAM_INVALID, "至少需要 1 个正确选项");
            }
            if (type == TYPE_SINGLE && correctCount > 1) {
                throw new BizException(ErrorCode.PARAM_INVALID, "单选题正确选项只能有 1 个");
            }
            if (type == TYPE_MULTIPLE && correctCount < 2) {
                throw new BizException(ErrorCode.PARAM_INVALID, "多选题正确选项至少 2 个");
            }
            if (answer != null && !answer.isBlank()) {
                throw new BizException(ErrorCode.PARAM_INVALID, "选择题正确答案在选项上标注，不填答案字段");
            }
        } else if (type == TYPE_JUDGE) {
            String normalized = normalizeJudgeAnswer(answer);
            if (normalized == null) {
                throw new BizException(ErrorCode.PARAM_INVALID, "判断题答案须为「正确」或「错误」");
            }
        } else {
            if (answer == null || answer.isBlank()) {
                throw new BizException(ErrorCode.PARAM_INVALID, "简答题须填写参考答案");
            }
            if (scoringPoints == null || scoringPoints.stream().filter(p -> p != null && !p.isBlank()).count() < 2) {
                throw new BizException(ErrorCode.PARAM_INVALID, "简答题得分点至少 2 个（录入约定，结论 34）");
            }
        }
    }

    /** 知识点校验：1–3 个、启用状态、属同学科受控树（结论 9/44） */
    private List<Long> validateKnowledgeNodes(Long subjectId, List<Long> knowledgeNodeIds) {
        if (knowledgeNodeIds == null || knowledgeNodeIds.isEmpty()) {
            throw new BizException(ErrorCode.PARAM_INVALID, "知识点须为 1–3 个");
        }
        List<Long> distinctIds = knowledgeNodeIds.stream().distinct().toList();
        List<Map<String, Object>> nodes = questionKnowledgeMapper.listNodeInfo(distinctIds);
        if (nodes.size() != distinctIds.size()) {
            throw new BizException(ErrorCode.NOT_FOUND, "存在无效知识点");
        }
        for (Map<String, Object> node : nodes) {
            if (((Number) node.get("subjectId")).longValue() != subjectId) {
                throw new BizException(ErrorCode.PARAM_INVALID, "知识点须属于题目阶段所在学科");
            }
            if (((Number) node.get("status")).intValue() != 1) {
                throw new BizException(ErrorCode.PARAM_INVALID, "存在已停用知识点，停用节点不参与新录入");
            }
        }
        return distinctIds;
    }

    private void insertOptions(Long questionId, int type, List<QuestionSaveRequest.OptionItem> options) {
        if (type == TYPE_JUDGE || type == TYPE_ESSAY) {
            return; // 判断/简答无选项行
        }
        LocalDateTime now = nowUtc();
        List<QuestionSaveRequest.OptionItem> sorted = new ArrayList<>(options);
        sorted.sort(Comparator.comparing(QuestionSaveRequest.OptionItem::getKey));
        for (int i = 0; i < sorted.size(); i++) {
            QuestionSaveRequest.OptionItem item = sorted.get(i);
            QuestionOption option = new QuestionOption();
            option.setQuestionId(questionId);
            option.setOptionKey(item.getKey().trim().toUpperCase());
            option.setOptionText(item.getText().trim());
            option.setIsCorrect(Boolean.TRUE.equals(item.getIsCorrect()) ? 1 : 0);
            option.setSortOrder(i + 1);
            option.setCreatedAt(now);
            option.setUpdatedAt(now);
            questionOptionMapper.insert(option);
        }
    }

    private void insertKnowledge(Long questionId, List<Long> knowledgeNodeIds) {
        LocalDateTime now = nowUtc();
        for (Long nodeId : knowledgeNodeIds) {
            QuestionKnowledge relation = new QuestionKnowledge();
            relation.setQuestionId(questionId);
            relation.setKnowledgeNodeId(nodeId);
            relation.setCreatedAt(now);
            questionKnowledgeMapper.insert(relation);
        }
    }

    /** 组装正确答案（A-Q03）：单选=正确项 key / 多选=key 集合 / 判断=正确/错误 / 简答=参考答案 */
    private String assembleCorrectAnswer(Question question, List<QuestionViews.OptionItem> options) {
        return switch (question.getType()) {
            case TYPE_SINGLE -> options.stream()
                    .filter(opt -> opt.isCorrect() != null && opt.isCorrect() == 1)
                    .map(QuestionViews.OptionItem::key).findFirst().orElse(null);
            case TYPE_MULTIPLE -> options.stream()
                    .filter(opt -> opt.isCorrect() != null && opt.isCorrect() == 1)
                    .map(QuestionViews.OptionItem::key).sorted().collect(Collectors.joining(""));
            case TYPE_JUDGE, TYPE_ESSAY -> question.getAnswer();
            default -> null;
        };
    }

    private String normalizeAnswer(int type, String answer) {
        if (type == TYPE_JUDGE) {
            return normalizeJudgeAnswer(answer);
        }
        if (type == TYPE_ESSAY) {
            return answer == null || answer.isBlank() ? null : answer.trim();
        }
        return null; // 单选/多选答案在选项表
    }

    private String normalizeJudgeAnswer(String answer) {
        if (answer == null || answer.isBlank()) {
            return null;
        }
        String text = answer.trim();
        if (JUDGE_TRUE.contains(text)) {
            return "正确";
        }
        if (JUDGE_FALSE.contains(text)) {
            return "错误";
        }
        return null;
    }

    /** 状态流转：读改写 + 版本守卫（乐观锁冲突 10004，D4-14） */
    private void transition(Long id, Integer currentVersion, int targetStatus, String rejectReason) {
        updateGuarded(id, currentVersion, wrapper -> wrapper
                .set(Question::getStatus, targetStatus)
                .set(Question::getRejectReason, rejectReason));
    }

    /** 带版本守卫的更新（显式 set 支持 NULL 清空；冲突 10004） */
    private void updateGuarded(Long id, Integer currentVersion,
                               Consumer<LambdaUpdateWrapper<Question>> sets) {
        LambdaUpdateWrapper<Question> wrapper = new LambdaUpdateWrapper<Question>()
                .eq(Question::getId, id)
                .eq(Question::getVersion, currentVersion)
                .set(Question::getVersion, currentVersion + 1)
                .set(Question::getUpdatedAt, nowUtc());
        sets.accept(wrapper);
        if (questionMapper.update(null, wrapper) == 0) {
            throw new BizException(ErrorCode.CONFLICT);
        }
    }

    private void requireClientVersion(Integer clientVersion, Integer currentVersion) {
        if (clientVersion != null && currentVersion != null && !clientVersion.equals(currentVersion)) {
            throw new BizException(ErrorCode.CONFLICT);
        }
    }

    private Map<Integer, Long> toIntCountMap(List<Map<String, Object>> rows, String key) {
        Map<Integer, Long> map = new HashMap<>();
        for (Map<String, Object> row : rows) {
            map.put(((Number) row.get(key)).intValue(), ((Number) row.get("cnt")).longValue());
        }
        return map;
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private double round2(double value) {
        return Math.round(value * 100.0) / 100.0;
    }

    private LocalDateTime nowUtc() {
        return LocalDateTime.now(ZoneOffset.UTC);
    }

    /** 供导入/导出使用的题型中文名映射 */
    static final Map<Integer, String> TYPE_NAMES = Map.of(
            TYPE_SINGLE, "单选", TYPE_MULTIPLE, "多选", TYPE_JUDGE, "判断", TYPE_ESSAY, "简答");
    static final Map<Integer, String> DIFFICULTY_NAMES = Map.of(1, "简单", 2, "中等", 3, "困难");
    static final Map<Integer, String> STATUS_NAMES = Map.of(
            STATUS_PUBLISHED, "已上架", STATUS_OFFLINE, "已下架",
            STATUS_PENDING, "待审核", 4, "草稿", STATUS_REJECTED, "已驳回");

    /** Excel 导出导出明细 DTO（easyexcel 按列名映射） */
    public static final class ExportRow {
        public ExportRow(Long id, String subjectName, String stageName, String type, String difficulty,
                         String status, String content, String correctAnswer, String analysis,
                         String knowledgeNodes, String tags) {
            this.id = id;
            this.subjectName = subjectName;
            this.stageName = stageName;
            this.type = type;
            this.difficulty = difficulty;
            this.status = status;
            this.content = content;
            this.correctAnswer = correctAnswer;
            this.analysis = analysis;
            this.knowledgeNodes = knowledgeNodes;
            this.tags = tags;
        }

        public Long getId() { return id; }
        public String getSubjectName() { return subjectName; }
        public String getStageName() { return stageName; }
        public String getType() { return type; }
        public String getDifficulty() { return difficulty; }
        public String getStatus() { return status; }
        public String getContent() { return content; }
        public String getCorrectAnswer() { return correctAnswer; }
        public String getAnalysis() { return analysis; }
        public String getKnowledgeNodes() { return knowledgeNodes; }
        public String getTags() { return tags; }

        private final Long id;
        private final String subjectName;
        private final String stageName;
        private final String type;
        private final String difficulty;
        private final String status;
        private final String content;
        private final String correctAnswer;
        private final String analysis;
        private final String knowledgeNodes;
        private final String tags;
    }

    /** 导出/预览共用：按筛选取题目（导出上限 1 万行，超出抛 PARAM_INVALID） */
    List<Question> listForExport(String keyword, Long subjectId, Long stageId,
                                 Integer type, Integer difficulty, Integer status) {
        LambdaQueryWrapper<Question> wrapper = new LambdaQueryWrapper<>();
        if (keyword != null && !keyword.isBlank()) {
            wrapper.like(Question::getContent, keyword.trim());
        }
        if (stageId != null) {
            wrapper.eq(Question::getStageId, stageId);
        } else if (subjectId != null) {
            List<Long> subjectStageIds = stageInfoMap().values().stream()
                    .filter(info -> info.subjectId() == subjectId.longValue())
                    .map(StageInfo::stageId).toList();
            if (subjectStageIds.isEmpty()) {
                return List.of();
            }
            wrapper.in(Question::getStageId, subjectStageIds);
        }
        if (type != null) {
            wrapper.eq(Question::getType, type);
        }
        if (difficulty != null) {
            wrapper.eq(Question::getDifficulty, difficulty);
        }
        if (status != null) {
            wrapper.eq(Question::getStatus, status);
        }
        wrapper.orderByDesc(Question::getId).last("LIMIT " + (EXPORT_MAX_ROWS + 1));
        List<Question> list = questionMapper.selectList(wrapper);
        if (list.size() > EXPORT_MAX_ROWS) {
            throw new BizException(ErrorCode.PARAM_INVALID,
                    "匹配题目超过 1 万行导出上限，请缩小筛选范围");
        }
        return list;
    }

    /** 组装导出明细行（批量查询选项/知识点，避免行级 N+1） */
    public List<ExportRow> buildExportRows(String keyword, Long subjectId, Long stageId,
                                    Integer type, Integer difficulty, Integer status) {
        List<Question> questions = listForExport(keyword, subjectId, stageId, type, difficulty, status);
        List<Long> ids = questions.stream().map(Question::getId).toList();
        Map<Long, List<QuestionViews.OptionItem>> optionsByQuestion = new HashMap<>();
        Map<Long, List<String>> knowledgeByQuestion = new HashMap<>();
        if (!ids.isEmpty()) {
            for (QuestionOption opt : questionOptionMapper.selectList(new LambdaQueryWrapper<QuestionOption>()
                    .in(QuestionOption::getQuestionId, ids)
                    .orderByAsc(QuestionOption::getSortOrder))) {
                optionsByQuestion.computeIfAbsent(opt.getQuestionId(), k -> new ArrayList<>())
                        .add(new QuestionViews.OptionItem(opt.getOptionKey(), opt.getOptionText(),
                                opt.getIsCorrect()));
            }
            for (Map<String, Object> row : questionKnowledgeMapper.listKnowledgeByQuestionIds(ids)) {
                long qid = ((Number) row.get("questionId")).longValue();
                knowledgeByQuestion.computeIfAbsent(qid, k -> new ArrayList<>())
                        .add((String) row.get("name"));
            }
        }
        Map<Long, StageInfo> stages = stageInfoMap();
        List<ExportRow> rows = new ArrayList<>();
        for (Question question : questions) {
            StageInfo stage = stages.get(question.getStageId());
            List<QuestionViews.OptionItem> options =
                    optionsByQuestion.getOrDefault(question.getId(), List.of());
            String correctAnswer = assembleCorrectAnswer(question, options);
            rows.add(new ExportRow(question.getId(),
                    stage == null ? "" : stage.subjectName(),
                    stage == null ? "" : stage.stageName(),
                    TYPE_NAMES.getOrDefault(question.getType(), String.valueOf(question.getType())),
                    DIFFICULTY_NAMES.getOrDefault(question.getDifficulty(), ""),
                    STATUS_NAMES.getOrDefault(question.getStatus(), ""),
                    question.getContent(), correctAnswer, question.getAnalysis(),
                    String.join("；", knowledgeByQuestion.getOrDefault(question.getId(), List.of())),
                    question.getTags()));
        }
        return rows;
    }

    /** 导出模板（A-Q14）：表头 + 示例行 */
    public List<QuestionImportModels.ExcelRow> templateRows() {
        QuestionImportModels.ExcelRow example = new QuestionImportModels.ExcelRow();
        example.setContent("Java 中 HashMap 在 JDK 8 之后采用什么数据结构？");
        example.setStage("Java 基础");
        example.setType("单选");
        example.setDifficulty("中等");
        example.setOptionA("数组 + 链表");
        example.setOptionB("数组 + 链表 + 红黑树");
        example.setOptionC("纯红黑树");
        example.setOptionD("链表");
        example.setCorrectAnswer("B");
        example.setAnalysis("JDK 8 引入红黑树优化链表过长场景。");
        example.setKnowledgePoints("集合框架");

        QuestionImportModels.ExcelRow essay = new QuestionImportModels.ExcelRow();
        essay.setContent("请简述 MySQL 索引的作用与使用代价。");
        essay.setStage("Java 基础");
        essay.setType("简答");
        essay.setDifficulty("中等");
        essay.setCorrectAnswer("索引通过额外的数据结构加速查询，但占用存储空间并使写入变慢。");
        essay.setAnalysis("从查询加速、空间占用、写入开销三个方面作答。");
        essay.setScoringPoints("答出索引可加速查询" + System.lineSeparator() + "答出索引占用额外存储空间"
                + System.lineSeparator() + "答出索引会降低写入性能");
        essay.setKnowledgePoints("索引");
        return List.of(example, essay);
    }

    /** 导入预览存取（Redis 一次性 token，绑定操作人） */
    QuestionImportModels.ImportRow[] readPreviewPayload(String previewToken) {
        String payload = redis.opsForValue().get(IMPORT_PREVIEW_KEY + previewToken);
        if (payload == null) {
            throw new BizException(ErrorCode.NOT_FOUND, "导入预览已失效，请重新上传解析");
        }
        try {
            QuestionImportModels.ImportPayload parsed =
                    objectMapper.readValue(payload, QuestionImportModels.ImportPayload.class);
            Long operatorId = CurrentUserContext.getUserId();
            if (parsed.operatorId() == null || !parsed.operatorId().equals(operatorId)) {
                throw new BizException(ErrorCode.NOT_FOUND, "导入预览与当前操作人不匹配");
            }
            return parsed.rows().toArray(new QuestionImportModels.ImportRow[0]);
        } catch (JsonProcessingException e) {
            log.error("题库导入预览反序列化失败", e);
            throw new BizException(ErrorCode.NOT_FOUND, "导入预览数据损坏，请重新解析");
        }
    }

    void savePreviewPayload(List<QuestionImportModels.ImportRow> rows, String token) {
        try {
            String payload = objectMapper.writeValueAsString(
                    new QuestionImportModels.ImportPayload(CurrentUserContext.getUserId(), rows));
            redis.opsForValue().set(IMPORT_PREVIEW_KEY + token, payload, IMPORT_PREVIEW_TTL);
        } catch (JsonProcessingException e) {
            log.error("题库导入预览序列化失败", e);
            throw new BizException(ErrorCode.INTERNAL_ERROR);
        }
    }

    void deletePreviewToken(String token) {
        redis.delete(IMPORT_PREVIEW_KEY + token);
    }

    // ==================== 导入解析辅助 ====================

    private Integer parseTypeName(String text) {
        if (text == null) return null;
        return switch (text.trim()) {
            case "单选" -> TYPE_SINGLE;
            case "多选" -> TYPE_MULTIPLE;
            case "判断" -> TYPE_JUDGE;
            case "简答" -> TYPE_ESSAY;
            default -> null;
        };
    }

    private Integer parseDifficultyName(String text) {
        if (text == null || text.isBlank()) return null;
        return switch (text.trim()) {
            case "简单" -> 1;
            case "中等" -> 2;
            case "困难" -> 3;
            default -> null;
        };
    }

    /** 选项 A~D 解析：非空即选项；单选须恰好 1 个正确、多选 ≥2 个正确 */
    private List<QuestionImportModels.OptionPayload> parseExcelOptions(
            QuestionImportModels.ExcelRow row, int type) {
        List<QuestionImportModels.OptionPayload> options = new ArrayList<>();
        String[][] specs = {{"A", row.getOptionA()}, {"B", row.getOptionB()},
                {"C", row.getOptionC()}, {"D", row.getOptionD()}};
        int filled = 0;
        int correct = 0;
        String answer = row.getCorrectAnswer() == null ? "" : row.getCorrectAnswer().trim().toUpperCase();
        Set<String> correctKeys = new LinkedHashSet<>();
        for (String ch : answer.split("")) {
            if (!ch.isEmpty()) {
                correctKeys.add(ch);
            }
        }
        for (String[] spec : specs) {
            String text = trimToNull(spec[1]);
            if (text == null) {
                continue;
            }
            filled++;
            boolean isCorrect = correctKeys.contains(spec[0]);
            if (isCorrect) {
                correct++;
            }
            options.add(new QuestionImportModels.OptionPayload(spec[0], text, isCorrect));
        }
        if (filled < 2 || correct < 1 || (type == TYPE_MULTIPLE && correct < 2)
                || (type == TYPE_SINGLE && correct > 1)) {
            return null;
        }
        return options;
    }

    /** 知识点列解析：逗号分隔名称，须命中同学科且启用节点；≤3 个 */
    private KnowledgeParse parseKnowledgeNodes(String text, StageInfo stage,
                                               Map<Long, Map<String, Object>> nodesById) {
        String trimmed = trimToNull(text);
        if (trimmed == null) {
            return new KnowledgeParse(List.of(), null); // 可选列
        }
        String[] names = KNOWLEDGE_SPLIT_PATTERN.split(trimmed);
        List<Long> nodeIds = new ArrayList<>();
        for (String nameRaw : names) {
            String name = trimToNull(nameRaw);
            if (name == null) {
                continue;
            }
            Map<String, Object> matched = null;
            for (Map<String, Object> node : nodesById.values()) {
                if (name.equals(String.valueOf(node.get("name")))) {
                    if (((Number) node.get("subjectId")).longValue() == stage.subjectId()) {
                        if (((Number) node.get("status")).intValue() == 1) {
                            matched = node;
                            break;
                        }
                        return new KnowledgeParse(null, "知识点「" + name + "」已停用，不参与新录入");
                    }
                }
            }
            if (matched == null) {
                return new KnowledgeParse(null, "知识点「" + name + "」不存在或不属于阶段所在学科");
            }
            if (!nodeIds.add(((Number) matched.get("id")).longValue())) {
                return new KnowledgeParse(null, "知识点「" + name + "」重复");
            }
            if (nodeIds.size() > 3) {
                return new KnowledgeParse(null, "知识点须为 1–3 个");
            }
        }
        return new KnowledgeParse(nodeIds, null);
    }

    private record KnowledgeParse(List<Long> nodeIds, String error) {
    }

    private String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
