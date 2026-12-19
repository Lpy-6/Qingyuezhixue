import axios from 'axios'
import type { R } from '@/types/api'

/**
 * axios 封装：学员端令牌域（与后台互不通用，需求 16.1）；
 * code=0 解包 data，业务失败抛出错误对象（含 code/message/fieldErrors）。
 * 令牌快照即时失效（结论 85）接入后补充 401 统一跳登录。
 */
export const request = axios.create({
  baseURL: import.meta.env.VITE_API_BASE as string,
  timeout: 15000,
})

const TOKEN_KEY = 'qingyue.portal.token'

/** 令牌失效（401）时广播，供登录态 store 同步清空（避免绕过 store 直接改本地存储） */
export const PORTAL_UNAUTHORIZED_EVENT = 'portal:unauthorized'

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY)
}

request.interceptors.request.use((config) => {
  const token = getToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

request.interceptors.response.use(
  (response) => {
    const body = response.data as R<unknown>
    if (body.code !== 0) {
      return Promise.reject(body)
    }
    return response
  },
  (error) => {
    if (error.response?.status === 401) {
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

export async function post<T>(url: string, data?: unknown): Promise<T> {
  const res = await request.post<R<T>>(url, data)
  return res.data.data
}
