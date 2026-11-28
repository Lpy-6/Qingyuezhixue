import { get, post, put, del } from '@/api/request'
import type {
  BatchOperationResult,
  PageResult,
  QuestionDetail,
  QuestionImportPreview,
  QuestionListItem,
  QuestionStats,
} from '@/types/api'

/** 题库管理接口（04 §5.6，A-Q01~A-Q15 + A-K05） */

export interface QuestionSavePayload {
  stageId: number
  type: number
  difficulty?: number
  content: string
  options?: { key: string; text: string; isCorrect: boolean }[]
  /** 判断题「正确/错误」或简答题参考答案；选择题不传 */
  answer?: string
  /** 简答题得分点（≥2） */
  scoringPoints?: string[]
  analysis?: string
  tags?: string
  knowledgeNodeIds: number[]
  version?: number
}

export function getQuestionStats(): Promise<QuestionStats> {
  return get('/questions/stats')
}

export function pageQuestions(params: {
  keyword?: string
  subjectId?: number
  stageId?: number
  type?: number
  difficulty?: number
  status?: number
  page?: number
  pageSize?: number
}): Promise<PageResult<QuestionListItem>> {
  return get('/questions', params)
}

export function getQuestionDetail(id: number): Promise<QuestionDetail> {
  return get(`/questions/${id}`)
}

export function createQuestion(data: QuestionSavePayload): Promise<QuestionDetail> {
  return post('/questions', data)
}

export function updateQuestion(id: number, data: QuestionSavePayload): Promise<QuestionDetail> {
  return put(`/questions/${id}`, data)
}

export function deleteQuestion(id: number): Promise<void> {
  return del(`/questions/${id}`)
}

/** 审核：通过 → 已上架（清驳回原因）；不通过 → 已驳回（原因必填） */
export function auditQuestion(id: number, pass: boolean, rejectReason?: string): Promise<void> {
  return post(`/questions/${id}/audit`, { pass, rejectReason })
}

/** 上架/下架：action = on | off（已下架 → 重新上架 → 待审核） */
export function changeQuestionStatus(id: number, action: 'on' | 'off'): Promise<void> {
  return put(`/questions/${id}/status`, { action })
}

/** 已驳回 → 重新提交 → 待审核 */
export function resubmitQuestion(id: number): Promise<void> {
  return post(`/questions/${id}/resubmit`)
}

/** 批量上架/下架（全量校验，任一非法流转 → 30006 整体不执行） */
export function batchQuestionStatus(ids: number[], action: 'on' | 'off'): Promise<void> {
  return post('/questions/batch-status', { ids, action })
}

/** 批量删除（部分成功语义：被作答的逐条失败） */
export function batchDeleteQuestions(ids: number[]): Promise<BatchOperationResult> {
  return post('/questions/batch-delete', { ids })
}

/** Excel 导入两段式①（≤500 行逐行校验，30005 + fileErrors） */
export function importQuestionPreview(file: File): Promise<QuestionImportPreview> {
  const form = new FormData()
  form.append('file', file)
  return post('/questions/import/preview', form)
}

/** Excel 导入两段式②（单事务全量成功或回滚；入库状态=待审核） */
export function importQuestionConfirm(previewToken: string): Promise<number> {
  return post('/questions/import/confirm', { previewToken })
}

/** 下载导入模板与导出走原生 blob 流（request.ts 对 blob 响应跳过 JSON 校验） */
export async function fetchQuestionTemplate(): Promise<Blob> {
  const { request } = await import('@/api/request')
  const res = await request.get('/questions/import/template', { responseType: 'blob' })
  return res.data as Blob
}

/** 按当前筛选导出 Excel（同步流 ≤1 万行） */
export async function exportQuestions(params: {
  keyword?: string
  subjectId?: number
  stageId?: number
  type?: number
  difficulty?: number
  status?: number
}): Promise<Blob> {
  const { request } = await import('@/api/request')
  const res = await request.get('/questions/export', { params, responseType: 'blob' })
  return res.data as Blob
}

/** A-K05 题目批量设知识点（覆盖式重建每题关联；权限 knowledge:edit） */
export function batchSetKnowledge(questionIds: number[], knowledgeNodeIds: number[]): Promise<void> {
  return post('/questions/batch-knowledge', { questionIds, knowledgeNodeIds })
}
