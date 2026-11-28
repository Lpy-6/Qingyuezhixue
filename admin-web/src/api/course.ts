import { get, post, put, del } from '@/api/request'
import type { CourseImportPreview, CourseStats, CourseView, PageResult } from '@/types/api'

/** B站课程库接口（04 §5.4，A-C01~A-C08；多学科口径见 D4-20） */

export interface CourseSavePayload {
  name: string
  coverUrl?: string
  durationMinutes: number
  /** 关联学科多选；空=其他学科兜底；首个为主学科 */
  subjectIds?: number[]
  source: number
  link?: string
  version?: number
}

export function getCourseStats(): Promise<CourseStats> {
  return get('/courses/stats')
}

export function pageCourses(params: {
  keyword?: string
  /** 0 表示「其他学科」（subject_id IS NULL） */
  subjectId?: number
  source?: number
  orphan?: boolean
  page?: number
  pageSize?: number
}): Promise<PageResult<CourseView>> {
  return get('/courses', params)
}

export function createCourse(data: CourseSavePayload): Promise<CourseView> {
  return post('/courses', data)
}

export function updateCourse(id: number, data: CourseSavePayload): Promise<CourseView> {
  return put(`/courses/${id}`, data)
}

export function deleteCourse(id: number): Promise<void> {
  return del(`/courses/${id}`)
}

/** 批量导入两段式①：Excel 文件上传逐行校验（D4-20，≤1000 行） */
export function importCoursePreview(file: File): Promise<CourseImportPreview> {
  const form = new FormData()
  form.append('file', file)
  return post('/courses/import/preview', form)
}

/** 下载课程导入模板（xlsx，列与用户数据格式一致） */
export async function fetchCourseTemplate(): Promise<Blob> {
  const { request } = await import('@/api/request')
  const res = await request.get('/courses/import/template', { responseType: 'blob' })
  return res.data as Blob
}

/** 批量导入两段式②：凭 token 单事务全量成功或回滚 */
export function importCourseConfirm(previewToken: string): Promise<number> {
  return post('/courses/import/confirm', { previewToken })
}

/** 孤课视图：未被任何路线引用的课程 */
export function pageOrphanCourses(params?: {
  page?: number
  pageSize?: number
}): Promise<PageResult<CourseView>> {
  return get('/courses/orphans', params)
}
