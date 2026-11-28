import { getRefreshToken, post, request, setRefreshToken, setToken } from '@/api/request'
import { useUserStore } from '@/store/user'

/** A-A01 登录成功签发管理端双令牌（aud: admin），accessToken 2h；含权限码与角色码快照 */
interface LoginResult {
  accessToken: string
  refreshToken: string
  permissions: string[]
  roleCode: string
}

export function adminLogin(username: string, password: string): Promise<LoginResult> {
  return post<LoginResult>('/auth/login', { username, password })
}

/** 登录成功后的统一落库：双令牌 + 用户名快照 + 权限码/角色码（同步写入 store 驱动路由守卫） */
export async function loginAndPersist(username: string, password: string): Promise<void> {
  const result = await adminLogin(username, password)
  setToken(result.accessToken)
  setRefreshToken(result.refreshToken)
  useUserStore().login(result.accessToken, username, result.permissions ?? [], result.roleCode ?? '')
}

/**
 * A-A03 登出：先请求服务端失效会话（access 黑名单 + refresh 快照删除），
 * 后端不可达时不阻断本地清态，保证用户始终能退出。
 */
export async function adminLogout(): Promise<void> {
  const refreshToken = getRefreshToken()
  try {
    await request.post('/auth/logout', null, {
      headers: refreshToken ? { 'X-Refresh-Token': refreshToken } : {},
    })
  } catch {
    // 登出幂等：服务端会话失效失败时由前端清态兜底
  }
}