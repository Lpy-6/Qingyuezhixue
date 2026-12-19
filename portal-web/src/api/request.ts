import axios from 'axios'
import type { AxiosError, AxiosRequestConfig, InternalAxiosRequestConfig } from 'axios'
import type { R } from '@/types/api'

/**
 * axios 封装：学员端令牌域（与后台互不通用，需求 16.1）。
 * - code=0 解包 data，业务失败抛出后端统一错误体（含 code/message/fieldErrors）。
 * - access 过期（401）时用 refreshToken 轮换一次新双令牌并自动重放原请求；
 *   刷新失败则清空登录态并广播 PORTAL_UNAUTHORIZED_EVENT，由 store 与路由同步回游客视图。
 */
export const request = axios.create({
  baseURL: import.meta.env.VITE_API_BASE as string,
  timeout: 15000,
})

const TOKEN_KEY = 'qingyue.portal.token'
const REFRESH_KEY = 'qingyue.portal.refreshToken'

/** 令牌失效（401 且无法刷新）时广播，供登录态 store 同步清空 */
export const PORTAL_UNAUTHORIZED_EVENT = 'portal:unauthorized'
/** 令牌静默刷新成功后广播，携带最新昵称/头像（轮换响应附带） */
export const PORTAL_TOKEN_REFRESHED_EVENT = 'portal:token-refreshed'

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token)
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_KEY)
}

export function setRefreshToken(token: string): void {
  localStorage.setItem(REFRESH_KEY, token)
}

/** 清空双令牌（只清凭证，不动展示用的昵称/头像缓存） */
export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(REFRESH_KEY)
}

request.interceptors.request.use((config) => {
  const token = getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

interface RetryConfig extends InternalAxiosRequestConfig {
  _retried?: boolean
}

let refreshing: Promise<string | null> | null = null

/** 单飞刷新：并发 401 共用同一次 refresh，避免旧 refreshToken 被二次使用触发轮换失效 */
function refreshAccessToken(): Promise<string | null> {
  if (refreshing) return refreshing
  const refreshToken = getRefreshToken()
  if (!refreshToken) return Promise.resolve(null)
  refreshing = axios
    .post<R<{ accessToken: string; refreshToken: string; nickname: string | null; avatar: string | null }>>(
      `${import.meta.env.VITE_API_BASE as string}/auth/refresh`,
      null,
      { headers: { 'X-Refresh-Token': refreshToken }, timeout: 15000 },
    )
    .then((res) => {
      const body = res.data
      if (body.code !== 0 || !body.data?.accessToken) return null
      setToken(body.data.accessToken)
      setRefreshToken(body.data.refreshToken)
      window.dispatchEvent(new CustomEvent(PORTAL_TOKEN_REFRESHED_EVENT, { detail: body.data }))
      return body.data.accessToken
    })
    .catch(() => null)
    .finally(() => {
      refreshing = null
    })
  return refreshing
}

function isAuthEntryUrl(url?: string): boolean {
  if (!url) return false
  return ['/auth/refresh', '/auth/login', '/auth/register', '/auth/reset', '/auth/verify'].some((p) =>
    url.includes(p),
  )
}

request.interceptors.response.use(
  (response) => {
    const body = response.data as R<unknown>
    if (body.code !== 0) {
      return Promise.reject(body)
    }
    return response
  },
  async (error: AxiosError<R<unknown>>) => {
    const status = error.response?.status
    const config = error.config as RetryConfig | undefined
    if (status === 401 && config && !config._retried && !isAuthEntryUrl(config.url)) {
      config._retried = true
      const newToken = await refreshAccessToken()
      if (newToken) {
        config.headers.Authorization = `Bearer ${newToken}`
        return request.request(config)
      }
      clearToken()
      window.dispatchEvent(new Event(PORTAL_UNAUTHORIZED_EVENT))
    }
    return Promise.reject(error.response?.data ?? error)
  },
)

export async function get<T>(url: string, params?: Record<string, unknown>): Promise<T> {
  const res = await request.get<R<T>>(url, { params })
  return res.data.data
}

export async function post<T>(url: string, data?: unknown, config?: AxiosRequestConfig): Promise<T> {
  const res = await request.post<R<T>>(url, data, config)
  return res.data.data
}

export async function put<T>(url: string, data?: unknown): Promise<T> {
  const res = await request.put<R<T>>(url, data)
  return res.data.data
}

export async function del<T>(url: string): Promise<T> {
  const res = await request.delete<R<T>>(url)
  return res.data.data
}

/** multipart 上传（头像等）：返回后端 data */
export async function upload<T>(url: string, form: FormData): Promise<T> {
  const res = await request.post<R<T>>(url, form)
  return res.data.data
}