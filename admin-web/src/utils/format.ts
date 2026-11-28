/** 展示层工具：UTC 时间本地化与手机号打码（database-rules 3.5） */

/** 后端返回 "yyyy-MM-dd HH:mm:ss"（UTC 无时区标记），按 UTC 解析后本地化展示 */
export function formatUtc(value?: string | null): string {
  if (!value) return '--'
  const date = new Date(value.replace(' ', 'T') + 'Z')
  if (Number.isNaN(date.getTime())) return value
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
    `${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

/** 手机号打码展示（138****8000） */
export function maskMobile(value?: string | null): string {
  if (!value) return '--'
  return value.length === 11 ? `${value.slice(0, 3)}****${value.slice(-4)}` : value
}