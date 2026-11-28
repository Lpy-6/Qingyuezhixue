import axios from 'axios'
import type { R } from '@/types/api'

/**
 * axios 封装：后台独立令牌域（与学员端互不通用，需求 16.1）。
 * 401 统一清登录态回登录页；权限码由 usePermissionStore 维护。
 */
export const request = axios.create({
  baseURL: import.meta.env.VITE_API_BASE as string,
  timeout: 15000,
})

const TOKEN_KEY = 'qingyue.admin.token'
const REFRESH_TOKEN_KEY = 'qingyue.admin.refreshToken'

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token)
}

export function getRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_TOKEN_KEY)
}

export function setRefreshToken(token: string): void {
  localStorage.setItem(REFRESH_TOKEN_KEY, token)
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(REFRESH_TOKEN_KEY)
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
    // 文件流（CSV/后续附件下载）不是统一 R 包装，必须跳过 JSON 业务码校验
    if (response.config.responseType === 'blob' || response.config.responseType === 'arraybuffer') {
      return response
    }
    const body = response.data as R<unknown>
    if (body && body.code !== 0) {
      return Promise.reject(body)
    }
    return response
  },
  (error) => {
    if (error.response?.status === 401) {
      clearToken()
      window.location.href = '/admin/login'
    }
    const data = error.response?.data
    // responseType=blob 时，错误体也会被 axios 包成 Blob；解析后保留业务 message
    if (data instanceof Blob) {
      return data.text().then((text) => {
        try {
          return Promise.reject(JSON.parse(text) as R<unknown>)
        } catch {
          return Promise.reject(error)
        }
      })
    }
    return Promise.reject(data ?? error)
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

export async function put<T>(url: string, data?: unknown): Promise<T> {
  const res = await request.put<R<T>>(url, data)
  return res.data.data
}

export async function del<T>(url: string, data?: unknown): Promise<T> {
  const res = await request.delete<R<T>>(url, { data })
  return res.data.data
}
