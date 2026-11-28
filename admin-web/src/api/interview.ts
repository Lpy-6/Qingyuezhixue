import { get, post, put, del } from '@/api/request'
import type { DimensionItem, PageResult, TemplateDetail, TemplateListItem } from '@/types/api'

/** 面试模板管理接口（04 §5.9，A-TP01~A-TP06） */

export interface TemplateSavePayload {
  name: string
  subjectId: number
  dimensions: { dimensionId: number; weight: number }[]
  status?: number
  version?: number
}

export function pageInterviewTemplates(params?: {
  subjectId?: number
  page?: number
  pageSize?: number
}): Promise<PageResult<TemplateListItem>> {
  return get('/interview-templates', params)
}

export function getInterviewTemplate(id: number): Promise<TemplateDetail> {
  return get(`/interview-templates/${id}`)
}

export function createInterviewTemplate(data: TemplateSavePayload): Promise<TemplateDetail> {
  return post('/interview-templates', data)
}

/** 编辑=全量覆盖 dimensions（物理删旧插新）；历史报告靠维度快照不受影响 */
export function updateInterviewTemplate(
  id: number,
  data: TemplateSavePayload,
): Promise<TemplateDetail> {
  return put(`/interview-templates/${id}`, data)
}

export function updateInterviewTemplateStatus(id: number, status: number): Promise<TemplateDetail> {
  return put(`/interview-templates/${id}/status`, { status })
}

/** 被面试发起流水引用阻断 30007（data 携带 launchCount） */
export function deleteInterviewTemplate(id: number): Promise<void> {
  return del(`/interview-templates/${id}`)
}

/** ===== 维度字典管理（A-DIM01~A-DIM04；新增随 dimension:edit 承载，无删除接口） ===== */

export function listDimensions(): Promise<DimensionItem[]> {
  return get('/capability-dimensions')
}

export function createDimension(data: {
  name: string
  description?: string
  sortOrder?: number
}): Promise<DimensionItem> {
  return post('/capability-dimensions', data)
}

export function updateDimension(
  id: number,
  data: { name: string; description?: string; sortOrder?: number; version?: number },
): Promise<DimensionItem> {
  return put(`/capability-dimensions/${id}`, data)
}

/** 启用/停用（停用不参与新模板，不影响历史报告快照） */
export function updateDimensionStatus(id: number, status: number): Promise<DimensionItem> {
  return put(`/capability-dimensions/${id}/status`, { status })
}
