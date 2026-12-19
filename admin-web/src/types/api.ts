/** 统一响应体（后端 common/response/R.java 对应） */
export interface R<T> {
  code: number
  message: string
  data: T
  fieldErrors?: Record<string, string>
}

/** 统一分页结构（04 §2.4：page 从 1 起，pageSize 默认 10 上限 100） */
export interface PageResult<T> {
  list: T[]
  total: number
  page: number
  pageSize: number
}

/** ===== 用户管理（A-M01~A-M08） ===== */

export interface AdminUserView {
  id: number
  username: string
  mobile: string | null
  email: string | null
  roleId: number
  roleName: string | null
  roleCode: string | null
  status: number
  isBuiltin: number
  lastLoginAt: string | null
  createdAt: string
}

export interface AdminUserDetail {
  user: AdminUserView
  logs: PageResult<OperationLogView>
}

export interface BatchOperationResult {
  success: number
  skipped: { id: number; reason: string }[]
}

/** ===== 角色权限（A-L01~A-L05，仅超管） ===== */

export interface RoleView {
  id: number
  name: string
  code: string
  description: string | null
  isPreset: number
  userCount: number
  permissionCount: number
  permissionGroups: string[]
}

export interface PermissionNode {
  id: number
  name: string
  code: string
  type: number
  children?: PermissionNode[]
}

export interface PermissionTreeResult {
  tree: PermissionNode[]
  checkedIds: number[]
}

/** ===== 操作日志（A-G01~A-G04） ===== */

export interface OperationLogView {
  id: number
  userId: number
  username: string
  action: string
  targetType: string
  targetName: string
  detail: string | null
  ip: string
  createdAt: string
}

/** ===== 系统设置（A-ST01~A-ST03） ===== */

export interface SystemSettingView {
  siteName: string
  siteDescription: string | null
  logoUrl: string | null
  defaultAvatar: string | null
}
/** ===== 学科管理（A-S01~A-S11，含阶段） ===== */

export interface StageItem {
  id: number
  subjectId: number
  name: string
  icon: string | null
  sortOrder: number
  status: number
  version: number
  questionCount: number
}

export interface SubjectView {
  id: number
  name: string
  icon: string
  description: string
  themeColor: string
  sortOrder: number
  status: number
  version: number
  courseCount: number
  routeCount: number
  questionCount: number
  stages: StageItem[]
}

export interface SubjectStats {
  totalSubjects: number
  subjectsWithStages: number
  totalStages: number
  totalQuestions: number
}

/** 学科删除阻断时的引用计数（30007 data） */
export interface SubjectReferences {
  stageCount: number
  questionCount: number
  courseCount: number
  routeCount: number
  knowledgeNodeCount: number
  interviewQuestionCount: number
  templateCount: number
  launchCount: number
}

/** ===== B站课程库（A-C01~A-C08） ===== */

export interface CourseView {
  id: number
  name: string
  coverUrl: string | null
  durationMinutes: number
  /** 主学科（首个关联学科，null=其他学科） */
  subjectId: number | null
  subjectName: string
  /** 全部关联学科（按提交顺序，多学科口径 D4-20） */
  subjectIds: number[]
  subjectNames: string[]
  source: number
  link: string | null
  bvid: string | null
  playCount: number
  version: number
  routeCount: number
  referencedRouteNames: string[]
  createdAt: string
}

export interface CourseStats {
  courseCount: number
  totalDurationMinutes: number
  linkedSubjectCount: number
  orphanCount: number
}

export interface CourseImportRow {
  row: number
  name: string
  durationMinutes: number
  /** 主学科（首个，null=其他学科） */
  primarySubjectId: number | null
  subjectIds: number[]
  subjectNames: string[]
  source: number
  bvid: string | null
  link: string | null
  coverUrl: string | null
  warning: string | null
}

export interface CourseImportPreview {
  totalRows: number
  validRows: CourseImportRow[]
  warningCount: number
  invalidRows: FileItemError[]
  previewToken: string
}

/** 导入行级错误（04 §2.3 fileErrors） */
export interface FileItemError {
  row: number
  field: string
  reason: string
}

/** ===== 学习路线管理（A-R01~A-R09） ===== */

export interface RouteCourseItem {
  routeCourseId: number
  courseId: number
  name: string
  coverUrl: string | null
  link: string | null
  bvid: string | null
  durationMinutes: number | null
  source: number | null
  sortOrder: number
}

export interface RouteCard {
  id: number
  name: string
  status: number
  subjectId: number
  subjectName: string | null
  icon: string | null
  targetEducation: string | null
  audience: string | null
  description: string | null
  courseCount: number
  totalDurationMinutes: number
  coursePreview: RouteCourseItem[]
  version: number
  createdAt: string
}

export interface RouteDetail {
  id: number
  name: string
  status: number
  subjectId: number
  subjectName: string | null
  icon: string | null
  targetEducation: string | null
  audience: string | null
  description: string | null
  version: number
  courses: RouteCourseItem[]
}

/** ===== 题库管理（A-Q01~A-Q15） ===== */

export interface QuestionStats {
  total: number
  published: number
  pendingReview: number
  singleCount: number
  multipleCount: number
  judgeCount: number
  essayCount: number
}

export interface QuestionListItem {
  id: number
  content: string
  stageId: number
  stageName: string | null
  subjectName: string | null
  type: number
  difficulty: number
  status: number
  tags: string | null
  createdAt: string
}

export interface QuestionOptionItem {
  key: string
  text: string
  isCorrect: number
}

export interface QuestionKnowledgeRef {
  id: number
  name: string
  parentId: number | null
  parentName: string | null
}

export interface QuestionAnswerStats {
  answerCount: number
  correctCount: number
  accuracyRate: number | null
}

export interface QuestionDetail {
  id: number
  stageId: number
  stageName: string | null
  subjectName: string | null
  type: number
  difficulty: number
  content: string
  options: QuestionOptionItem[]
  correctAnswer: string | null
  answer: string | null
  scoringPoints: string[] | null
  analysis: string | null
  tags: string | null
  knowledgeNodes: QuestionKnowledgeRef[]
  status: number
  rejectReason: string | null
  version: number
  answerStats: QuestionAnswerStats
}

/** 题库 Excel 导入预览（A-Q12） */
export interface QuestionImportRow {
  row: number
  stageId: number
  stageName: string
  type: number
  difficulty: number
  content: string
  options: { key: string; text: string; isCorrect: boolean }[] | null
  answer: string | null
  analysis: string | null
  knowledgeNodeIds: number[] | null
}

export interface QuestionImportPreview {
  totalRows: number
  validCount: number
  invalidCount: number
  validRows: QuestionImportRow[]
  invalidRows: FileItemError[]
  previewToken: string
}

/** ===== 面试题库（A-I01~A-I15） ===== */

export interface InterviewQuestionListItem {
  id: number
  content: string
  subjectId: number
  subjectName: string | null
  sourceType: number
  sourceDocName: string | null
  difficulty: number
  topic: string | null
  offListTopic: boolean
  knowledgeNodes: string[]
  status: number
  createdAt: string
}

export interface InterviewQuestionDetail {
  id: number
  subjectId: number
  subjectName: string | null
  content: string
  referenceAnswer: string | null
  scoringPoints: string[] | null
  knowledgeNodes: QuestionKnowledgeRef[]
  topic: string | null
  offListTopic: boolean
  difficulty: number
  tags: string | null
  sourceType: number
  sourceDocName: string | null
  status: number
  version: number
  createdAt: string
}

export interface TopicItem {
  id: number
  name: string
  sortOrder: number
  version: number
  questionCount: number
  offList: boolean
}

export interface TopicOption {
  id: number | null
  name: string
}

export interface InterviewImportPreview {
  fileName: string
  fileSize: number
  parsedCount: number
  samples: { row: number; content: string; referenceAnswer: string }[]
  previewToken: string
}

export interface InterviewExcelRow {
  row: number
  subjectId: number
  subjectName: string
  content: string
  referenceAnswer: string | null
  scoringPoints: string[] | null
  knowledgeNodeIds: number[] | null
  topic: string | null
  difficulty: number | null
  tags: string | null
}

export interface InterviewExcelPreview {
  totalRows: number
  validCount: number
  invalidCount: number
  validRows: InterviewExcelRow[]
  invalidRows: FileItemError[]
  previewToken: string
}

/** ===== 知识点树管理（A-K01~A-K04） ===== */

export interface KnowledgeNodeView {
  id: number
  parentId: number | null
  name: string
  sortOrder: number
  status: number
  version: number
  questionCount: number
  interviewQuestionCount: number
}

export interface KnowledgeCreateResult {
  node: KnowledgeNodeView
  scaleWarning: string | null
}

/** ===== 面试模板管理（A-TP01~A-TP06） ===== */

export interface DimensionWeightView {
  dimensionId: number
  dimensionName: string
  weight: string
}

export interface TemplateListItem {
  id: number
  name: string
  subjectId: number
  subjectName: string | null
  status: number
  version: number
  dimensions: DimensionWeightView[]
}

export type TemplateDetail = TemplateListItem

/** ===== 维度字典管理（A-DIM01~A-DIM04） ===== */

export interface DimensionItem {
  id: number
  name: string
  description: string | null
  sortOrder: number
  status: number
  version: number
  templateCount: number
}

/** ===== 学员管理（A-U01~A-U09） ===== */

export interface StudentListItem {
  id: number
  nickname: string
  avatar: string | null
  mobileMasked: string
  status: number
  createdAt: string
  learnDays: number
  practiceCount: number
  interviewCount: number
}

export interface StudentProfile {
  id: number
  nickname: string
  avatar: string | null
  status: number
  mobileMasked: string
  email: string | null
  gender: number
  preferredSubjectName: string | null
  createdAt: string
  lastLoginAt: string | null
}

export interface StudentStats {
  learnDays: number
  learnedCourseCount: number
  practiceCount: number
  correctCount: number
  /** 正确率（%，含重复练习；无作答为 null） */
  accuracyRate: number | null
  practiceDays: number
  /** 连续学习天数：截至昨日连续每日至少一次有效作答 */
  streakDays: number
  interviewCount: number
  wrongPendingCount: number
}

export interface StudentLaunchItem {
  launchedAt: string
  subjectName: string | null
  difficulty: number
  questionCount: number
  /** 1 进行中 / 2 已完成 / 3 出题失败已退还 */
  status: number
  refundedAt: string | null
}

export interface StudentTodayLaunch {
  launchedToday: number
  remainingToday: number
  dailyQuota: number
  launches: StudentLaunchItem[]
}

export interface StudentDetail {
  profile: StudentProfile
  stats: StudentStats
  todayLaunch: StudentTodayLaunch
}

export interface StudentInterviewItem {
  id: number
  startedAt: string
  subjectName: string | null
  templateName: string
  difficulty: number
  questionCount: number
  overallScore: number | null
  /** 1 正常 / 2 降级评分 */
  scoreMode: number
  hasReport: boolean
}
