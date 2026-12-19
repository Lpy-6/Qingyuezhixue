/** 统一响应体（后端 common/response/R.java 对应） */
export interface R<T> {
  code: number
  message: string
  data: T
  fieldErrors?: Record<string, string>
}

/** 统一分页结构 */
export interface PageResult<T> {
  list: T[]
  total: number
  page: number
  pageSize: number
}

/** ===== 首页（04 §4.2，P-H01~P-H04） ===== */
/** P-H04 站点信息（公开）：与管理端系统设置同一数据源 */
export interface SiteInfo {
  siteName: string
  siteDescription: string | null
  logoUrl: string | null
  defaultAvatar: string | null
}

export interface PlatformStats {
  /** 精选面试题 = 启用面试题数 */
  interviewQuestionCount: number
  studentCount: number
  /** AI 面试次数 = 已生成报告场次（结论 96） */
  interviewCount: number
  /** 好评率：全系统无评价入口，接口恒为 null，前端展示占位文案（D4-3） */
  goodRate: number | null
}

export interface HotStage {
  stageId: number
  subjectId: number
  subjectName: string
  stageName: string
  questionCount: number
}

export interface LearningStats {
  /** 截至昨日连续每日至少一次有效作答的天数（需求 4.6） */
  consecutiveDays: number
  /** 练习正确率（百分比，按次数含重复）；无有效作答时为 null */
  accuracyRate: number | null
  totalPracticeCount: number
}

export interface WeekTrendItem {
  /** 格式 YYYY-MM-DD */
  date: string
  count: number
}

export interface LearningOverview {
  learningStats: LearningStats
  /** 近 7 天练习量，含今日 */
  weekTrend: WeekTrendItem[]
  todayCount: number
  /** 为 false 时首页弹出新手引导（结论 71） */
  guideFinished: boolean
  preferredSubjectId: number | null
}
