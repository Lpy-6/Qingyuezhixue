/** ===== 学员端认证与个人中心（04 §4.1 / §4.3） ===== */

export type SmsCodeType = 'register' | 'login' | 'reset' | 'rebind_old' | 'rebind_new'

/** 登录/注册/刷新响应：双令牌 + 头部展示所需昵称与头像 */
export interface PortalLoginResult {
  accessToken: string
  refreshToken: string
  nickname: string | null
  avatar: string | null
}

export interface SmsCodeResult {
  expireSeconds: number
  /** 仅开发 mock 模式返回验证码，前端直接提示；生产环境为 null */
  devCode?: string | null
}

export interface ResetVerifyResult {
  resetToken: string
}

export interface OauthBindingItem {
  id: number
  provider: string
  boundAt: string | null
}

export interface ProfileStats {
  practiceCount: number
  interviewCount: number
  wrongQuestionCount: number
  totalPracticeDays: number
  accuracyRate: number | null
  consecutiveDays: number
}

/** P-M01 个人信息 */
export interface ProfileView {
  id: number
  nickname: string
  mobile: string
  email: string | null
  gender: number
  avatar: string | null
  preferredSubjectId: number | null
  preferredSubjectName: string | null
  guideFinished: boolean
  oauthBindings: OauthBindingItem[]
  stats: ProfileStats
}

/** P-M02 修改资料入参 */
export interface UpdateProfilePayload {
  nickname: string
  email?: string | null
  gender?: number | null
  avatar?: string | null
  preferredSubjectId?: number | null
}

/** P-B01 公开学科项 */
export interface SubjectBrief {
  id: number
  name: string
  icon: string
  description: string
  themeColor: string
  sortOrder: number
  stageCount: number
}

export interface UploadResult {
  url: string
}