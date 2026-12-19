import { get } from '@/api/request'
import type { SiteInfo } from '@/types/api'

/** P-H04 站点信息（公开）：品牌名 / Logo / 描述，与管理端系统设置联动 */
export function getSiteInfo(): Promise<SiteInfo> {
  return get('/site-info')
}