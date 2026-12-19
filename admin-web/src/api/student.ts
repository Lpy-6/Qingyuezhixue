import { del, get, post, put } from '@/api/request'
import type {
  BatchOperationResult,
  PageResult,
  StudentDetail,
  StudentInterviewItem,
  StudentListItem,
} from '@/types/api'

/** 学员管理接口（04 §5.11，A-U01~A-U09） */

export function pageStudents(params: {
  keyword?: string
  status?: number
  page?: number
  pageSize?: number
}): Promise<PageResult<StudentListItem>> {
  return get('/students', params)
}

/** 启用 / 禁用（禁用后该学员全部令牌即时失效） */
export function updateStudentStatus(id: number, status: number): Promise<void> {
  return put(`/students/${id}/status`, { status })
}

export function batchStudentStatus(ids: number[], status: number): Promise<BatchOperationResult> {
  return put('/students/batch-status', { ids, status })
}

/** 删除学员：逻辑删除 + 解除身份关联；响应含练习数 / 面试场数 */
export function deleteStudent(id: number): Promise<{ practiceCount: number; interviewCount: number }> {
  return del(`/students/${id}`)
}

export function batchDeleteStudents(ids: number[]): Promise<BatchOperationResult> {
  return post('/students/batch-delete', { ids })
}

/** 重置密码：服务端生成随机短密码，明文仅一次返回 */
export function resetStudentPassword(id: number): Promise<{ newPassword: string }> {
  return post(`/students/${id}/reset-password`)
}

export function studentDetail(id: number): Promise<StudentDetail> {
  return get(`/students/${id}/detail`)
}

export function pageStudentInterviews(
  id: number,
  page?: number,
  pageSize?: number,
): Promise<PageResult<StudentInterviewItem>> {
  return get(`/students/${id}/interviews`, { page, pageSize })
}

/** 导出学员列表（Excel 同步流，上限 1 万行） */
export async function exportStudents(params: {
  keyword?: string
  status?: number
}): Promise<Blob> {
  const { request } = await import('@/api/request')
  const res = await request.get('/students/export', { params, responseType: 'blob' })
  return res.data as Blob
}
