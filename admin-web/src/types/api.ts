/** 统一响应体（后端 common/response/R.java 对应） */
export interface R<T> {
  code: number
  message: string
  data: T
  fieldErrors?: Record<string, string>
}

/** 统一分页结构（04 §2.4：page 从 1 起，pageSize 默认 10 上限 100） */
export interface PageResult<T> {
  list: T[]
  total: number
  page: number
  pageSize: number
}

/** ===== 用户管理（A-M01~A-M08） ===== */

export interface AdminUserView {
  id: number
  username: string
  mobile: string | null
  email: string | null
  roleId: number
  roleName: string | null
  roleCode: string | null
  status: number
  isBuiltin: number
  lastLoginAt: string | null
  createdAt: string
}

export interface AdminUserDetail {
  user: AdminUserView
  logs: PageResult<OperationLogView>
}

export interface BatchOperationResult {
  success: number
  skipped: { id: number; reason: string }[]
}

/** ===== 角色权限（A-L01~A-L05，仅超管） ===== */

export interface RoleView {
  id: number
  name: string
  code: string
  description: string | null
  isPreset: number
  userCount: number
  permissionCount: number
  permissionGroups: string[]
}

export interface PermissionNode {
  id: number
  name: string
  code: string
  type: number
  children?: PermissionNode[]
}

export interface PermissionTreeResult {
  tree: PermissionNode[]
  checkedIds: number[]
}

/** ===== 操作日志（A-G01~A-G04） ===== */

export interface OperationLogView {
  id: number
  userId: number
  username: string
  action: string
  targetType: string
  targetName: string
  detail: string | null
  ip: string
  createdAt: string
}

/** ===== 系统设置（A-ST01~A-ST03） ===== */

export interface SystemSettingView {
  siteName: string
  siteDescription: string | null
  logoUrl: string | null
  defaultAvatar: string | null
}