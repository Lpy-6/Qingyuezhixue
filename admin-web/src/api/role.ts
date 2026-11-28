import { del, get, post, put } from '@/api/request'
import type { PermissionTreeResult, RoleView } from '@/types/api'

/** 角色权限接口（04 §5.13，A-L01~A-L05，仅超管） */

export function listRoles(): Promise<RoleView[]> {
  return get('/roles')
}

export function createRole(data: {
  name: string
  code: string
  description?: string
}): Promise<RoleView> {
  return post('/roles', data)
}

export function deleteRole(id: number): Promise<void> {
  return del(`/roles/${id}`)
}

export function permissionTree(roleId?: number): Promise<PermissionTreeResult> {
  return get('/permissions/tree', roleId ? { roleId } : undefined)
}

export function saveRolePermissions(id: number, permissionIds: number[]): Promise<void> {
  return put(`/roles/${id}/permissions`, { permissionIds })
}