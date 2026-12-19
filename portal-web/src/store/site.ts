import { ref } from 'vue'
import { defineStore } from 'pinia'
import { getSiteInfo } from '@/api/site'

/** 接口未就绪或读取失败时的兜底品牌，与默认种子值一致 */
export const DEFAULT_SITE_NAME = '轻悦智学'
export const DEFAULT_SITE_DESC = '机构自用学员平台：看路线 · 刷题 · AI 模拟面试'

/**
 * 站点品牌（P-H04）：品牌名 / Logo / 描述由管理端系统设置维护，学员端全局联动。
 * 登录态无关，游客同样读取公开接口。
 */
export const useSiteStore = defineStore('site', () => {
  const siteName = ref(DEFAULT_SITE_NAME)
  const siteDescription = ref('')
  const logoUrl = ref('')
  const defaultAvatar = ref('')
  const loaded = ref(false)

  async function load(): Promise<void> {
    if (loaded.value) return
    try {
      const info = await getSiteInfo()
      if (info.siteName?.trim()) siteName.value = info.siteName.trim()
      siteDescription.value = info.siteDescription ?? ''
      logoUrl.value = info.logoUrl ?? ''
      defaultAvatar.value = info.defaultAvatar ?? ''
      loaded.value = true
    } catch {
      // 读取失败不阻塞页面，保持默认品牌；下次进入页面会再次尝试
    }
  }

  return { siteName, siteDescription, logoUrl, defaultAvatar, loaded, load }
})