import { get, post, put, del } from '@/api/request'
import type { PageResult, RouteCard, RouteDetail } from '@/types/api'

/** 学习路线管理接口（04 §5.5，A-R01~A-R09） */

export interface RouteSavePayload {
  name: string
  subjectId: number
  status?: number
  icon?: string
  targetEducation?: string
  audience?: string
  description?: string
  version?: number
}

export function pageRoutes(params: {
  status?: number
  page?: number
  pageSize?: number
}): Promise<PageResult<RouteCard>> {
  return get('/routes', params)
}

export function createRoute(data: RouteSavePayload): Promise<RouteDetail> {
  return post('/routes', data)
}

export function updateRoute(id: number, data: RouteSavePayload): Promise<RouteDetail> {
  return put(`/routes/${id}`, data)
}

export function updateRouteStatus(id: number, status: number): Promise<RouteDetail> {
  return put(`/routes/${id}/status`, { status })
}

export function deleteRoute(id: number): Promise<void> {
  return del(`/routes/${id}`)
}

/** 详情 / 学员视角预览：详情卡 + 课程表格（序号/BV 号/名称/时长/排序） */
export function routeDetail(id: number): Promise<RouteDetail> {
  return get(`/routes/${id}/detail`)
}

/** 从课程库添加：多选追加至末尾；返回实际新增数 */
export function addRouteCourses(id: number, courseIds: number[]): Promise<number> {
  return post(`/routes/${id}/courses`, { courseIds })
}

export function removeRouteCourse(id: number, courseId: number): Promise<void> {
  return del(`/routes/${id}/courses/${courseId}`)
}

/** ↑↓ 排序：引用顺序即学习顺序（结论 109）；orderedRouteCourseIds 全量传回 */
export function sortRouteCourses(id: number, orderedRouteCourseIds: number[]): Promise<void> {
  return put(`/routes/${id}/courses/sort`, { orderedRouteCourseIds })
}
