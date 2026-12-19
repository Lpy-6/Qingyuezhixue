import { getRefreshToken, post, request, getToken } from '@/api/request'
import type { R } from '@/types/api'
import type {
  PortalLoginResult,
  ResetVerifyResult,
  SmsCodeResult,
  SmsCodeType,
} from '@/types/user'

/** 学员端认证接口（04 §4.1，P-A01~P-A08） */

// P-A01 发送短信验证码
export function sendSmsCode(mobile: string, type: SmsCodeType): Promise<SmsCodeResult> {
  return post<SmsCodeResult>('/auth/sms-code', { mobile, type })
}

// P-A02 注册（注册即登录，返回双令牌）
export function register(payload: {
  mobile: string
  code: string
  password: string
  agreedProtocol: boolean
}): Promise<PortalLoginResult> {
  return post<PortalLoginResult>('/auth/register', payload)
}

// P-A03 密码登录（account 支持手机号或邮箱）
export function loginPassword(payload: {
  account: string
  password: string
  rememberMe: boolean
}): Promise<PortalLoginResult> {
  return post<PortalLoginResult>('/auth/login/password', payload)
}

// P-A04 验证码登录
export function loginSms(payload: {
  mobile: string
  code: string
  rememberMe: boolean
}): Promise<PortalLoginResult> {
  return post<PortalLoginResult>('/auth/login/sms', payload)
}

// P-A05 找回密码·验证手机号，返回一次性 resetToken
export function resetVerify(payload: { mobile: string; code: string }): Promise<ResetVerifyResult> {
  return post<ResetVerifyResult>('/auth/reset/verify', payload)
}

// P-A06 找回密码·重置
export function resetPassword(payload: { resetToken: string; newPassword: string }): Promise<void> {
  return post<void>('/auth/reset', payload)
}

// P-A08 登出（access + refresh 一并吊销；幂等，失败可忽略）
export async function logoutApi(): Promise<void> {
  const headers: Record<string, string> = {}
  const refresh = getRefreshToken()
  if (refresh) headers['X-Refresh-Token'] = refresh
  const access = getToken()
  if (access) headers.Authorization = `Bearer ${access}`
  const res = await request.post<R<void>>('/auth/logout', null, { headers })
  if (res.data.code !== 0) {
    throw res.data
  }
}