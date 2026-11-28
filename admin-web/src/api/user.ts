import { del, get, post, put } from '@/api/request'
import type {
  AdminUserDetail,
  AdminUserView,
  BatchOperationResult,
  PageResult,
} from '@/types/api'

/** 用户管理接口（04 §5.12，A-M01~A-M08） */

export function pageUsers(params: {
  keyword?: string
  roleId?: number
  status?: number
  page?: number
  pageSize?: number
}): Promise<PageResult<AdminUserView>> {
  return get('/users', params)
}

export function createUser(data: {
  username: string
  mobile?: string
  email?: string
  roleId: number
  password: string
  status?: number
}): Promise<AdminUserView> {
  return post('/users', data)
}

export function updateUser(
  id: number,
  data: { mobile?: string; email?: string; roleId?: number; status?: number },
): Promise<AdminUserView> {
  return put(`/users/${id}`, data)
}

export function batchUserStatus(ids: number[], status: number): Promise<BatchOperationResult> {
  return put('/users/batch-status', { ids, status })
}

export function deleteUser(id: number): Promise<void> {
  return del(`/users/${id}`)
}

export function batchDeleteUsers(ids: number[]): Promise<BatchOperationResult> {
  return post('/users/batch-delete', { ids })
}

export function resetUserPassword(id: number): Promise<{ newPassword: string }> {
  return post(`/users/${id}/reset-password`)
}

export function userDetail(
  id: number,
  logPage?: number,
  logPageSize?: number,
): Promise<AdminUserDetail> {
  return get(`/users/${id}/detail`, { logPage, logPageSize })
}