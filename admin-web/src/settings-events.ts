/** 系统设置保存后的跨组件同步事件名（Settings 页 → AdminLayout 品牌区/标题联动） */
export const SETTINGS_UPDATED_EVENT = 'qingyue:settings-updated'

/** 设置视图的通用形状（与 SystemSettingView 对齐） */
export interface SettingsPayload {
  siteName: string
  siteDescription: string | null
  logoUrl: string | null
  defaultAvatar: string | null
}
