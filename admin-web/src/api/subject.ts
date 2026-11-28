import { get, post, put, del } from '@/api/request'
import type { SubjectStats, SubjectView, StageItem } from '@/types/api'

/** 学科管理接口（04 §5.3，A-S01~A-S11；阶段随学科权限点） */

export interface SubjectSavePayload {
  name: string
  icon: string
  description: string
  themeColor?: string
  status?: number
  version?: number
}

export interface StageSavePayload {
  name: string
  icon?: string
  status?: number
  version?: number
}

export function getSubjectStats(): Promise<SubjectStats> {
  return get('/subjects/stats')
}

/** 学科卡片列表（不分页，含课程/路线/题目计数与阶段列表） */
export function listSubjects(): Promise<SubjectView[]> {
  return get('/subjects')
}

export function createSubject(data: SubjectSavePayload): Promise<SubjectView> {
  return post('/subjects', data)
}

export function updateSubject(id: number, data: SubjectSavePayload): Promise<SubjectView> {
  return put(`/subjects/${id}`, data)
}

/** 上移/下移（交换相邻 sort_order） */
export function sortSubject(id: number, direction: 'up' | 'down'): Promise<void> {
  return put('/subjects/sort', { id, direction })
}

export function deleteSubject(id: number): Promise<void> {
  return del(`/subjects/${id}`)
}

export function createStage(subjectId: number, data: StageSavePayload): Promise<StageItem> {
  return post(`/subjects/${subjectId}/stages`, data)
}

export function updateStage(
  subjectId: number,
  id: number,
  data: StageSavePayload,
): Promise<StageItem> {
  return put(`/subjects/${subjectId}/stages/${id}`, data)
}

export function sortStage(
  subjectId: number,
  id: number,
  direction: 'up' | 'down',
): Promise<void> {
  return put(`/subjects/${subjectId}/stages/sort`, { id, direction })
}

export function updateStageStatus(
  subjectId: number,
  id: number,
  status: number,
): Promise<StageItem> {
  return put(`/subjects/${subjectId}/stages/${id}/status`, { status })
}

export function deleteStage(subjectId: number, id: number): Promise<void> {
  return del(`/subjects/${subjectId}/stages/${id}`)
}

/** 供课程库/题库等页面取学科下拉（运营角色均有 subject:view） */
export function subjectOptions(): Promise<{ id: number; name: string }[]> {
  return listSubjects().then((list) =>
    list.map((s) => ({ id: s.id, name: s.name })),
  )
}
