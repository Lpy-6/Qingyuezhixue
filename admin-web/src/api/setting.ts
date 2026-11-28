import { get, post, put } from '@/api/request'
import type { SystemSettingView } from '@/types/api'

/** 系统设置接口（04 §5.15，A-ST01~A-ST03） */

export function getSettings(): Promise<SystemSettingView> {
  return get('/settings')
}

export function updateSettings(data: {
  siteName: string
  siteDescription?: string
  logoUrl?: string
  defaultAvatar?: string
}): Promise<SystemSettingView> {
  return put('/settings', data)
}

export function resetSettings(): Promise<SystemSettingView> {
  return post('/settings/reset')
}