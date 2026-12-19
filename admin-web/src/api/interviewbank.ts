import { get, post, put, del } from '@/api/request'
import type {
  BatchOperationResult,
  InterviewExcelPreview,
  InterviewImportPreview,
  InterviewQuestionDetail,
  InterviewQuestionListItem,
  PageResult,
  TopicItem,
  TopicOption,
} from '@/types/api'

/** 面试题库接口（04 §5.7，A-I01~A-I16；词表 CRUD 在 topic.ts 段） */

export interface InterviewQuestionSavePayload {
  subjectId: number
  content: string
  referenceAnswer?: string
  scoringPoints?: string[]
  /** 知识点 1–3 个（与刷题库共用同一棵树） */
  knowledgeNodeIds?: number[]
  /** 主题；空串=「未分类」清空 */
  topic?: string
  difficulty?: number
  tags?: string
  version?: number
}

export function pageInterviewQuestions(params: {
  keyword?: string
  subjectId?: number
  topic?: string
  knowledgeNodeId?: number
  difficulty?: number
  unclassified?: boolean
  status?: number
  page?: number
  pageSize?: number
}): Promise<PageResult<InterviewQuestionListItem>> {
  return get('/interview-questions', params)
}

export function getInterviewQuestionDetail(id: number): Promise<InterviewQuestionDetail> {
  return get(`/interview-questions/${id}`)
}

export function createInterviewQuestion(
  data: InterviewQuestionSavePayload,
): Promise<InterviewQuestionDetail> {
  return post('/interview-questions', data)
}

export function updateInterviewQuestion(
  id: number,
  data: InterviewQuestionSavePayload,
): Promise<InterviewQuestionDetail> {
  return put(`/interview-questions/${id}`, data)
}

/** 启用/停用（status 1 启用 / 2 停用） */
export function updateInterviewQuestionStatus(id: number, status: number): Promise<void> {
  return put(`/interview-questions/${id}/status`, { status })
}

export function deleteInterviewQuestion(id: number): Promise<void> {
  return del(`/interview-questions/${id}`)
}

/** A-I16 批量删除（部分成功语义，skipped 逐条原因） */
export function batchDeleteInterviewQuestions(ids: number[]): Promise<BatchOperationResult> {
  return post('/interview-questions/batch-delete', { ids })
}

/** Markdown 导入两段式①：按 #~### 标题切题，≤500 道 */
export function importMarkdownPreview(file: File): Promise<InterviewImportPreview> {
  const form = new FormData()
  form.append('file', file)
  return post('/interview-questions/import/markdown/preview', form)
}

/** Markdown 导入两段式②：统一指定归类属性；subjectId 必填（Markdown 无方向列） */
export function importMarkdownConfirm(data: {
  previewToken: string
  subjectId: number
  topic?: string
  difficulty?: number
  knowledgeNodeIds?: number[]
  tags?: string
}): Promise<number> {
  return post('/interview-questions/import/markdown/confirm', data)
}

/** Excel 导入两段式①（表头：方向/题干/参考答案/得分点/知识点/主题/难度/标签） */
export function importExcelPreview(file: File): Promise<InterviewExcelPreview> {
  const form = new FormData()
  form.append('file', file)
  return post('/interview-questions/import/excel/preview', form)
}

/** Excel 导入两段式②：行级归类优先，确认参数兜底空缺 */
export function importExcelConfirm(data: {
  previewToken: string
  topic?: string
  difficulty?: number
  knowledgeNodeIds?: number[]
  tags?: string
}): Promise<number> {
  return post('/interview-questions/import/excel/confirm', data)
}

/** 按当前筛选导出 Excel（同步流 ≤1 万行；随 interview_bank:edit 校验） */
export async function exportInterviewQuestions(params: {
  keyword?: string
  subjectId?: number
  topic?: string
  knowledgeNodeId?: number
  difficulty?: number
  unclassified?: boolean
  status?: number
}): Promise<Blob> {
  const { request } = await import('@/api/request')
  const res = await request.get('/interview-questions/export', { params, responseType: 'blob' })
  return res.data as Blob
}

/** A-I12 词表分页（含 0 题主题与各主题题目数） */
export function pageInterviewTopics(params?: {
  page?: number
  pageSize?: number
}): Promise<PageResult<TopicItem>> {
  return get('/interview-topics', params)
}

/** A-I13 词表新增（interview_bank:upload） */
export function createInterviewTopic(data: {
  name: string
  sortOrder?: number
}): Promise<TopicItem> {
  return post('/interview-topics', data)
}

/** A-I13 词表编辑（改名同步迁移既有题目归类） */
export function updateInterviewTopic(
  id: number,
  data: { name: string; sortOrder?: number; version?: number },
): Promise<TopicItem> {
  return put(`/interview-topics/${id}`, data)
}

/** A-I14 删除词表项（下有题目引用 → 30007） */
export function deleteInterviewTopic(id: number): Promise<void> {
  return del(`/interview-topics/${id}`)
}

/** A-I15 全量主题下拉项（含「未分类」，id=null） */
export function interviewTopicOptions(): Promise<TopicOption[]> {
  return get('/interview-questions/topics/all')
}
