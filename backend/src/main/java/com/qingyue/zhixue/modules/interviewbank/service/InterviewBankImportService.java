package com.qingyue.zhixue.modules.interviewbank.service;

import com.alibaba.excel.EasyExcel;
import com.baomidou.mybatisplus.core.conditions.query.LambdaQueryWrapper;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.qingyue.zhixue.common.enums.ErrorCode;
import com.qingyue.zhixue.common.exception.BizException;
import com.qingyue.zhixue.common.response.FileItemError;
import com.qingyue.zhixue.modules.interviewbank.dto.InterviewBankModels;
import com.qingyue.zhixue.modules.interviewbank.entity.InterviewQuestion;
import com.qingyue.zhixue.modules.interviewbank.entity.InterviewQuestionKnowledge;
import com.qingyue.zhixue.modules.interviewbank.mapper.InterviewQuestionKnowledgeMapper;
import com.qingyue.zhixue.modules.interviewbank.mapper.InterviewQuestionMapper;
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
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/**
 * 面试题库 Markdown / Excel 导入与导出（A-I07~A-I11，两段式）。
 * Markdown 按 #~### 标题切题（标题=题干、正文=参考答案），确认时统一指定归类属性；
 * Excel 逐行校验（方向/题干/参考答案/得分点/知识点/主题/难度/标签），行级错误 30005 + fileErrors。
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class InterviewBankImportService {

    private static final int IMPORT_MAX_QUESTIONS = 500;
    private static final long EXPORT_MAX_ROWS = 10000;
    private static final String MD_PREVIEW_KEY = "import:preview:iq-md:";
    private static final String EXCEL_PREVIEW_KEY = "import:preview:iq-excel:";
    private static final Duration PREVIEW_TTL = Duration.ofMinutes(30);
    private static final Pattern HEADING_PATTERN = Pattern.compile("^#{1,3}\\s+(.+?)\\s*$");
    private static final Pattern KNOWLEDGE_SPLIT = Pattern.compile("[,，;；]");
    private static final Map<String, Integer> DIFFICULTY_NAMES = Map.of("简单", 1, "中等", 2, "困难", 3);
    private static final String UNCLASSIFIED_LABEL = "未分类";
    private static final int SOURCE_MARKDOWN = 2;
    private static final int SOURCE_EXCEL = 3;

    private final InterviewQuestionMapper interviewQuestionMapper;
    private final InterviewQuestionKnowledgeMapper knowledgeRelationMapper;
    private final InterviewBankService interviewBankService;
    private final StringRedisTemplate redis;
    private final ObjectMapper objectMapper;

    // ==================== Markdown 导入（A-I07/A-I08） ====================

    /** A-I07 Markdown 两段式①：按 #~### 标题切题，响应前 3 道样例 + token */
    public InterviewBankModels.ImportPreviewResult markdownPreview(MultipartFile file) {
        String markdown;
        try {
            markdown = new String(file.getBytes(), StandardCharsets.UTF_8);
        } catch (IOException e) {
            throw new BizException(ErrorCode.IMPORT_CHECK_FAILED, "文件读取失败");
        }
        List<InterviewBankModels.ParsedQuestion> questions = parseMarkdown(markdown);
        if (questions.isEmpty()) {
            throw new BizException(ErrorCode.IMPORT_CHECK_FAILED,
                    "未解析到题目：须以 # ~ ### 标题行切题（标题=题干，正文=参考答案）");
        }
        if (questions.size() > IMPORT_MAX_QUESTIONS) {
            throw new BizException(ErrorCode.IMPORT_CHECK_FAILED,
                    "单次导入上限 " + IMPORT_MAX_QUESTIONS + " 道，当前 " + questions.size() + " 道");
        }
        String token = UUID.randomUUID().toString().replace("-", "");
        saveMdPayload(MD_PREVIEW_KEY + token, file.getOriginalFilename(), questions);
        List<InterviewBankModels.SampleItem> samples = questions.stream()
                .limit(3)
                .map(q -> new InterviewBankModels.SampleItem(q.row(), q.content(), excerpt(q.referenceAnswer())))
                .toList();
        return new InterviewBankModels.ImportPreviewResult(file.getOriginalFilename(), file.getSize(),
                questions.size(), samples, token);
    }

    /**
     * A-I08 两段式②：统一指定归类属性批量入库；source_type=2、source_doc_name 落文件名（结论 118）。
     * subjectId 为必需（DB 非空列；Markdown 无方向列，为契约必要补充，前端导入弹窗提供方向选择）。
     */
    @Transactional
    @OperationLog(action = OperationActions.IMPORT, targetType = "interview_question",
            targetName = "'面试题 Markdown 导入'", detail = "#result + ' 道题目'")
    public int markdownConfirm(InterviewBankModels.MarkdownConfirmRequest request) {
        InterviewBankModels.ImportPayload payload = readMdPayload(request.getPreviewToken());
        Long subjectId = request.getSubjectId();
        interviewBankService.requireSubjectExistsPublic(subjectId);
        List<Long> knowledgeNodeIds = validateUnifiedKnowledge(subjectId, request.getKnowledgeNodeIds());
        Integer difficulty = request.getDifficulty() == null ? 2 : request.getDifficulty();
        String topic = blankToNull(request.getTopic());
        String tags = blankToNull(request.getTags());
        LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC);
        int count = 0;
        for (InterviewBankModels.ParsedQuestion question : payload.questions()) {
            InterviewQuestion entity = new InterviewQuestion();
            entity.setSubjectId(subjectId);
            entity.setContent(question.content());
            entity.setReferenceAnswer(blankToNull(question.referenceAnswer()));
            entity.setScoringPoints(List.of());
            entity.setTopic(topic);
            entity.setDifficulty(difficulty);
            entity.setTags(tags);
            entity.setSourceType(SOURCE_MARKDOWN);
            entity.setSourceDocName(payload.fileName());
            entity.setStatus(1);
            entity.setCreatedAt(now);
            entity.setUpdatedAt(now);
            interviewQuestionMapper.insert(entity);
            insertKnowledge(entity.getId(), knowledgeNodeIds, now);
            count++;
        }
        redis.delete(MD_PREVIEW_KEY + request.getPreviewToken());
        return count;
    }

    // ==================== Excel 导入（A-I09/A-I10） ====================

    /** A-I09 Excel 两段式①：逐行校验，行级错误 30005 + fileErrors；词表外主题允许（列表标注） */
    @Transactional(readOnly = true)
    public InterviewBankModels.ExcelPreviewResult excelPreview(MultipartFile file) {
        List<InterviewBankModels.ExcelRow> rows;
        try {
            rows = EasyExcel.read(file.getInputStream())
                    .head(InterviewBankModels.ExcelRow.class)
                    .sheet()
                    .doReadSync();
        } catch (IOException | RuntimeException e) {
            log.warn("面试题 Excel 解析失败: {}", e.getMessage());
            throw new BizException(ErrorCode.IMPORT_CHECK_FAILED, "Excel 解析失败，请使用导入模板填写");
        }
        if (rows.isEmpty()) {
            throw new BizException(ErrorCode.IMPORT_CHECK_FAILED, "未读取到数据行");
        }
        if (rows.size() > IMPORT_MAX_QUESTIONS) {
            throw new BizException(ErrorCode.IMPORT_CHECK_FAILED,
                    "单次导入上限 " + IMPORT_MAX_QUESTIONS + " 行，当前 " + rows.size() + " 行");
        }
        Map<String, Long> subjectIdsByName = new HashMap<>();
        for (Map<String, Object> row : interviewQuestionMapper.listSubjectNames()) {
            subjectIdsByName.put(String.valueOf(row.get("name")), ((Number) row.get("id")).longValue());
        }
        Map<Long, Map<String, Object>> nodesById = knowledgeRelationMapper.listAllNodeInfo().stream()
                .collect(Collectors.toMap(row -> ((Number) row.get("id")).longValue(), n -> n, (a, b) -> a));

        List<InterviewBankModels.ExcelParsedRow> validRows = new ArrayList<>();
        List<FileItemError> invalidRows = new ArrayList<>();
        for (int i = 0; i < rows.size(); i++) {
            int rowNo = i + 1;
            InterviewBankModels.ExcelRow row = rows.get(i);
            String content = trimToNull(row.getContent());
            if (content == null) {
                invalidRows.add(new FileItemError(rowNo, "题干", "题干不能为空"));
                continue;
            }
            String subjectName = trimToNull(row.getSubject());
            Long subjectId = subjectName == null ? null : subjectIdsByName.get(subjectName);
            if (subjectId == null) {
                invalidRows.add(new FileItemError(rowNo, "方向",
                        "方向「" + subjectName + "」不存在，须与学科管理词表一致"));
                continue;
            }
            Integer difficulty = null;
            if (row.getDifficulty() != null && !row.getDifficulty().isBlank()) {
                difficulty = DIFFICULTY_NAMES.get(row.getDifficulty().trim());
                if (difficulty == null) {
                    invalidRows.add(new FileItemError(rowNo, "难度", "难度须为 简单/中等/困难"));
                    continue;
                }
            }
            FileItemError knowledgeError = parseRowKnowledge(row, subjectId, nodesById, rowNo);
            if (knowledgeError != null) {
                invalidRows.add(knowledgeError);
                continue;
            }
            validRows.add(new InterviewBankModels.ExcelParsedRow(rowNo, subjectId, subjectName, content,
                    trimToNull(row.getReferenceAnswer()), parseScoringPoints(row.getScoringPoints()),
                    parseNodeIds(row, subjectId, nodesById), trimToNull(row.getTopic()),
                    difficulty, trimToNull(row.getTags())));
        }

        String token = UUID.randomUUID().toString().replace("-", "");
        saveExcelPayload(EXCEL_PREVIEW_KEY + token, file.getOriginalFilename(), validRows);
        return new InterviewBankModels.ExcelPreviewResult(rows.size(), validRows.size(),
                invalidRows.size(), validRows, invalidRows, token);
    }

    /** A-I10 两段式②：行级归类优先，确认参数兜底空缺字段；source_type=3；单事务 */
    @Transactional
    @OperationLog(action = OperationActions.IMPORT, targetType = "interview_question",
            targetName = "'面试题 Excel 导入'", detail = "#result + ' 道题目'")
    public int excelConfirm(InterviewBankModels.ExcelConfirmRequest request) {
        ExcelPreviewPayload payload = readExcelPayload(request.getPreviewToken());
        List<InterviewBankModels.ExcelParsedRow> rows = payload.rows();
        if (rows.isEmpty()) {
            throw new BizException(ErrorCode.IMPORT_CHECK_FAILED, "预览数据为空，请重新解析");
        }
        List<Long> unifiedKnowledge = request.getKnowledgeNodeIds() == null ? List.of()
                : request.getKnowledgeNodeIds().stream().distinct().toList();
        if (!unifiedKnowledge.isEmpty()) {
            List<Map<String, Object>> nodes = knowledgeRelationMapper.listNodeInfo(unifiedKnowledge);
            if (nodes.size() != unifiedKnowledge.size()) {
                throw new BizException(ErrorCode.NOT_FOUND, "存在无效知识点");
            }
            Set<Long> rowSubjects = rows.stream().map(InterviewBankModels.ExcelParsedRow::subjectId)
                    .collect(Collectors.toSet());
            boolean sameSubject = rowSubjects.size() == 1 && nodes.stream().allMatch(
                    node -> ((Number) node.get("subjectId")).longValue()
                            == rowSubjects.iterator().next().longValue());
            if (!sameSubject) {
                throw new BizException(ErrorCode.PARAM_INVALID,
                        "统一知识点须与文件内所有方向一致，请按方向分别导入");
            }
            boolean enabled = nodes.stream().allMatch(
                    node -> ((Number) node.get("status")).intValue() == 1);
            if (!enabled) {
                throw new BizException(ErrorCode.PARAM_INVALID, "存在已停用知识点");
            }
        }
        LocalDateTime now = LocalDateTime.now(ZoneOffset.UTC);
        int count = 0;
        for (InterviewBankModels.ExcelParsedRow row : rows) {
            InterviewQuestion entity = new InterviewQuestion();
            entity.setSubjectId(row.subjectId());
            entity.setContent(row.content());
            entity.setReferenceAnswer(row.referenceAnswer());
            entity.setScoringPoints(row.scoringPoints() == null ? List.of() : row.scoringPoints());
            entity.setTopic(row.topic() != null ? row.topic() : blankToNull(request.getTopic()));
            entity.setDifficulty(row.difficulty() != null ? row.difficulty()
                    : request.getDifficulty() == null ? 2 : request.getDifficulty());
            entity.setTags(row.tags() != null ? row.tags() : blankToNull(request.getTags()));
            entity.setSourceType(SOURCE_EXCEL);
            entity.setStatus(1);
            entity.setCreatedAt(now);
            entity.setUpdatedAt(now);
            interviewQuestionMapper.insert(entity);
            List<Long> nodeIds = row.knowledgeNodeIds().isEmpty() ? unifiedKnowledge
                    : row.knowledgeNodeIds();
            insertKnowledge(entity.getId(), nodeIds, now);
            count++;
        }
        redis.delete(EXCEL_PREVIEW_KEY + request.getPreviewToken());
        return count;
    }

    // ==================== A-I11 导出 ====================

    public List<InterviewBankModels.ExportRow> buildExportRows(String keyword, Long subjectId, String topic,
                                                        Long knowledgeNodeId, Integer difficulty,
                                                        Boolean unclassified, Integer status) {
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
        if (knowledgeNodeId != null) {
            List<Long> ids = interviewBankService.questionIdsByKnowledgeNode(knowledgeNodeId);
            if (ids.isEmpty()) {
                return List.of();
            }
            wrapper.in(InterviewQuestion::getId, ids);
        }
        wrapper.orderByDesc(InterviewQuestion::getId).last("LIMIT " + (EXPORT_MAX_ROWS + 1));
        List<InterviewQuestion> questions = interviewQuestionMapper.selectList(wrapper);
        if (questions.size() > EXPORT_MAX_ROWS) {
            throw new BizException(ErrorCode.PARAM_INVALID,
                    "匹配面试题超过 1 万行导出上限，请缩小筛选范围");
        }
        Map<Long, String> subjectNames = interviewQuestionMapper.listSubjectNames().stream()
                .collect(Collectors.toMap(row -> ((Number) row.get("id")).longValue(),
                        row -> String.valueOf(row.get("name"))));
        Map<Long, List<String>> knowledgeByQuestion = interviewBankService.loadKnowledgePublic(
                questions.stream().map(InterviewQuestion::getId).toList());

        List<InterviewBankModels.ExportRow> rows = new ArrayList<>();
        for (InterviewQuestion question : questions) {
            rows.add(new InterviewBankModels.ExportRow(question.getId(),
                    subjectNames.getOrDefault(question.getSubjectId(), ""),
                    question.getContent(), question.getReferenceAnswer(),
                    question.getScoringPoints() == null ? "" : String.join("；", question.getScoringPoints()),
                    String.join("；", knowledgeByQuestion.getOrDefault(question.getId(), List.of())),
                    question.getTopic() == null ? UNCLASSIFIED_LABEL : question.getTopic(),
                    switch (question.getDifficulty()) {
                        case 1 -> "简单";
                        case 2 -> "中等";
                        case 3 -> "困难";
                        default -> String.valueOf(question.getDifficulty());
                    },
                    question.getTags(),
                    question.getStatus() == 1 ? "启用" : "停用"));
        }
        return rows;
    }

    // ==================== 内部方法 ====================

    /** Markdown 切题：标题行（#~###）=题干，其后正文=参考答案 */
    private List<InterviewBankModels.ParsedQuestion> parseMarkdown(String markdown) {
        String[] lines = markdown.split("\\r?\\n");
        List<InterviewBankModels.ParsedQuestion> questions = new ArrayList<>();
        String currentTitle = null;
        int currentLine = 0;
        StringBuilder body = new StringBuilder();
        for (int i = 0; i < lines.length; i++) {
            Matcher matcher = HEADING_PATTERN.matcher(lines[i]);
            if (matcher.matches()) {
                if (currentTitle != null) {
                    questions.add(new InterviewBankModels.ParsedQuestion(currentLine, currentTitle,
                            body.toString().trim()));
                }
                currentTitle = matcher.group(1).trim();
                currentLine = i + 1;
                body = new StringBuilder();
            } else if (currentTitle != null) {
                body.append(lines[i]).append('\n');
            }
        }
        if (currentTitle != null) {
            questions.add(new InterviewBankModels.ParsedQuestion(currentLine, currentTitle,
                    body.toString().trim()));
        }
        return questions;
    }

    private FileItemError parseRowKnowledge(InterviewBankModels.ExcelRow row, Long subjectId,
                                            Map<Long, Map<String, Object>> nodesById, int rowNo) {
        String trimmed = trimToNull(row.getKnowledgePoints());
        if (trimmed == null) {
            return null;
        }
        int count = 0;
        for (String nameRaw : KNOWLEDGE_SPLIT.split(trimmed)) {
            String name = trimToNull(nameRaw);
            if (name == null) {
                continue;
            }
            Map<String, Object> matched = null;
            for (Map<String, Object> node : nodesById.values()) {
                if (name.equals(String.valueOf(node.get("name")))
                        && ((Number) node.get("subjectId")).longValue() == subjectId) {
                    matched = node;
                    break;
                }
            }
            if (matched == null) {
                return new FileItemError(rowNo, "知识点", "知识点「" + name + "」不存在或不属于该方向");
            }
            if (((Number) matched.get("status")).intValue() != 1) {
                return new FileItemError(rowNo, "知识点", "知识点「" + name + "」已停用");
            }
            count++;
            if (count > 3) {
                return new FileItemError(rowNo, "知识点", "知识点最多 3 个");
            }
        }
        return null;
    }

    private List<Long> parseNodeIds(InterviewBankModels.ExcelRow row, Long subjectId,
                                    Map<Long, Map<String, Object>> nodesById) {
        String trimmed = trimToNull(row.getKnowledgePoints());
        if (trimmed == null) {
            return List.of();
        }
        List<Long> nodeIds = new ArrayList<>();
        for (String nameRaw : KNOWLEDGE_SPLIT.split(trimmed)) {
            String name = trimToNull(nameRaw);
            if (name == null) {
                continue;
            }
            for (Map<String, Object> node : nodesById.values()) {
                if (name.equals(String.valueOf(node.get("name")))
                        && ((Number) node.get("subjectId")).longValue() == subjectId) {
                    nodeIds.add(((Number) node.get("id")).longValue());
                    break;
                }
            }
        }
        return nodeIds;
    }

    private List<String> parseScoringPoints(String text) {
        String trimmed = trimToNull(text);
        if (trimmed == null) {
            return List.of();
        }
        List<String> points = new ArrayList<>();
        for (String part : KNOWLEDGE_SPLIT.split(trimmed)) {
            String point = trimToNull(part);
            if (point != null) {
                points.add(point);
            }
        }
        return points;
    }

    private String excerpt(String text) {
        if (text == null || text.isBlank()) {
            return "";
        }
        return text.length() <= 60 ? text : text.substring(0, 60) + "…";
    }

    /** 统一知识点校验：启用、同学科 */
    private List<Long> validateUnifiedKnowledge(Long subjectId, List<Long> knowledgeNodeIds) {
        if (knowledgeNodeIds == null || knowledgeNodeIds.isEmpty()) {
            return List.of();
        }
        List<Long> distinctIds = knowledgeNodeIds.stream().distinct().toList();
        List<Map<String, Object>> nodes = knowledgeRelationMapper.listNodeInfo(distinctIds);
        if (nodes.size() != distinctIds.size()) {
            throw new BizException(ErrorCode.NOT_FOUND, "存在无效知识点");
        }
        for (Map<String, Object> node : nodes) {
            if (((Number) node.get("subjectId")).longValue() != subjectId) {
                throw new BizException(ErrorCode.PARAM_INVALID, "统一知识点须与所选方向同学科");
            }
            if (((Number) node.get("status")).intValue() != 1) {
                throw new BizException(ErrorCode.PARAM_INVALID, "存在已停用知识点");
            }
        }
        return distinctIds;
    }

    private void insertKnowledge(Long questionId, List<Long> knowledgeNodeIds, LocalDateTime now) {
        for (Long nodeId : knowledgeNodeIds) {
            InterviewQuestionKnowledge relation = new InterviewQuestionKnowledge();
            relation.setInterviewQuestionId(questionId);
            relation.setKnowledgeNodeId(nodeId);
            relation.setCreatedAt(now);
            knowledgeRelationMapper.insert(relation);
        }
    }

    private void saveMdPayload(String key, String fileName,
                               List<InterviewBankModels.ParsedQuestion> questions) {
        try {
            String payload = objectMapper.writeValueAsString(
                    new InterviewBankModels.ImportPayload(CurrentUserContext.getUserId(), fileName, questions));
            redis.opsForValue().set(key, payload, PREVIEW_TTL);
        } catch (JsonProcessingException e) {
            log.error("面试题 Markdown 预览序列化失败", e);
            throw new BizException(ErrorCode.INTERNAL_ERROR);
        }
    }

    private InterviewBankModels.ImportPayload readMdPayload(String previewToken) {
        String payload = redis.opsForValue().get(MD_PREVIEW_KEY + previewToken);
        if (payload == null) {
            throw new BizException(ErrorCode.NOT_FOUND, "导入预览已失效，请重新上传解析");
        }
        try {
            InterviewBankModels.ImportPayload parsed =
                    objectMapper.readValue(payload, InterviewBankModels.ImportPayload.class);
            Long operatorId = CurrentUserContext.getUserId();
            if (parsed.operatorId() == null || !parsed.operatorId().equals(operatorId)) {
                throw new BizException(ErrorCode.NOT_FOUND, "导入预览与当前操作人不匹配");
            }
            return parsed;
        } catch (JsonProcessingException e) {
            log.error("面试题 Markdown 预览反序列化失败", e);
            throw new BizException(ErrorCode.NOT_FOUND, "导入预览数据损坏，请重新解析");
        }
    }

    private void saveExcelPayload(String key, String fileName,
                                  List<InterviewBankModels.ExcelParsedRow> rows) {
        try {
            String payload = objectMapper.writeValueAsString(new ExcelPreviewPayload(
                    CurrentUserContext.getUserId(), fileName, rows));
            redis.opsForValue().set(key, payload, PREVIEW_TTL);
        } catch (JsonProcessingException e) {
            log.error("面试题 Excel 预览序列化失败", e);
            throw new BizException(ErrorCode.INTERNAL_ERROR);
        }
    }

    private ExcelPreviewPayload readExcelPayload(String previewToken) {
        String payload = redis.opsForValue().get(EXCEL_PREVIEW_KEY + previewToken);
        if (payload == null) {
            throw new BizException(ErrorCode.NOT_FOUND, "导入预览已失效，请重新上传解析");
        }
        try {
            ExcelPreviewPayload parsed = objectMapper.readValue(payload, ExcelPreviewPayload.class);
            Long operatorId = CurrentUserContext.getUserId();
            if (parsed.operatorId() == null || !parsed.operatorId().equals(operatorId)) {
                throw new BizException(ErrorCode.NOT_FOUND, "导入预览与当前操作人不匹配");
            }
            return parsed;
        } catch (JsonProcessingException e) {
            log.error("面试题 Excel 预览反序列化失败", e);
            throw new BizException(ErrorCode.NOT_FOUND, "导入预览数据损坏，请重新解析");
        }
    }

    /** Excel 预览载荷（绑定操作人） */
    private record ExcelPreviewPayload(Long operatorId, String fileName,
                                       List<InterviewBankModels.ExcelParsedRow> rows) {
    }

    private String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
