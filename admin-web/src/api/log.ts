import { request, del, get } from '@/api/request'
import type { OperationLogView, PageResult } from '@/types/api'

/** 操作日志接口（04 §5.14，A-G01~A-G04） */

export function pageLogs(params: {
  keyword?: string
  action?: string
  startDate?: string
  endDate?: string
  page?: number
  pageSize?: number
}): Promise<PageResult<OperationLogView>> {
  return get('/logs', params)
}

export function logDetail(id: number): Promise<OperationLogView> {
  return get(`/logs/${id}`)
}

export function clearLogs(): Promise<void> {
  return del('/logs')
}

/** A-G03 导出 CSV（blob 下载，携带 Authorization 头；window.open 无法带令牌） */
export async function exportLogs(params: {
  keyword?: string
  action?: string
  startDate?: string
  endDate?: string
}): Promise<void> {
  const res = await request.get<Blob>('/logs/export', {
    params,
    responseType: 'blob',
  })
  const url = URL.createObjectURL(res.data)
  const link = document.createElement('a')
  link.href = url
  link.download = `operation-log-${new Date().toISOString().slice(0, 10)}.csv`
  document.body.appendChild(link)
  link.click()
  link.remove()
  // 给浏览器留出启动下载的时间，再释放 object URL（立即 revoke 在部分浏览器会中断下载）
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}