import { defineStore } from 'pinia'
import { ref } from 'vue'
import {
  PORTAL_TOKEN_REFRESHED_EVENT,
  PORTAL_UNAUTHORIZED_EVENT,
  clearToken,
  getRefreshToken,
  getToken,
  setRefreshToken,
  setToken,
} from '@/api/request'
import { logoutApi } from '@/api/auth'
import { getProfile } from '@/api/profile'
import type { PortalLoginResult } from '@/types/user'

const NICKNAME_KEY = 'qingyue.portal.nickname'
const AVATAR_KEY = 'qingyue.portal.avatar'

/**
 * 学员登录态（双端令牌互不通用）。
 * 令牌在 request 层持有；本 store 同步 token、昵称、头像并维护登录判定。
 */
export const useUserStore = defineStore('user', () => {
  const token = ref<string | null>(getToken())
  const refreshToken = ref<string | null>(getRefreshToken())
  const nickname = ref(localStorage.getItem(NICKNAME_KEY) ?? '')
  const avatar = ref(localStorage.getItem(AVATAR_KEY) ?? '')
  const profileLoaded = ref(false)

  // 请求层遇到 401 且刷新失败：同步清空登录态，使依赖登录态的界面立即回到游客视图
  window.addEventListener(PORTAL_UNAUTHORIZED_EVENT, () => {
    token.value = null
    refreshToken.value = null
    nickname.value = ''
    avatar.value = ''
    profileLoaded.value = false
    localStorage.removeItem(NICKNAME_KEY)
    localStorage.removeItem(AVATAR_KEY)
  })

  // access 静默刷新成功：轮换后的新令牌与昵称/头像同步到内存态
  window.addEventListener(PORTAL_TOKEN_REFRESHED_EVENT, (event) => {
    const detail = (event as CustomEvent<Partial<PortalLoginResult>>).detail
    if (!detail) return
    token.value = getToken()
    refreshToken.value = getRefreshToken()
    if (detail.nickname != null) setProfileCache(detail.nickname, detail.avatar ?? '')
  })

  function setProfileCache(newNickname: string, newAvatar: string): void {
    nickname.value = newNickname
    avatar.value = newAvatar
    if (newNickname) localStorage.setItem(NICKNAME_KEY, newNickname)
    if (newAvatar) localStorage.setItem(AVATAR_KEY, newAvatar)
    else localStorage.removeItem(AVATAR_KEY)
  }

  function loggedIn(): boolean {
    return Boolean(token.value)
  }

  /** 登录 / 注册 / 刷新成功后写入完整会话 */
  function applySession(result: PortalLoginResult): void {
    setToken(result.accessToken)
    setRefreshToken(result.refreshToken)
    token.value = result.accessToken
    refreshToken.value = result.refreshToken
    setProfileCache(result.nickname ?? '', result.avatar ?? '')
  }

  /** 兼容旧调用：仅更新 access token */
  function login(newToken: string): void {
    setToken(newToken)
    token.value = newToken
  }

  /** 拉取个人资料并同步顶栏/侧栏展示信息（失败由调用方决定是否提示） */
  async function loadProfile(): Promise<void> {
    if (!loggedIn()) return
    const profile = await getProfile()
    setProfileCache(profile.nickname, profile.avatar ?? '')
    profileLoaded.value = true
  }

  /** 仅清本地登录态（令牌已被服务端吊销时使用） */
  function clearLocal(): void {
    token.value = null
    refreshToken.value = null
    nickname.value = ''
    avatar.value = ''
    profileLoaded.value = false
    clearToken()
    localStorage.removeItem(NICKNAME_KEY)
    localStorage.removeItem(AVATAR_KEY)
  }

  /** 退出登录：先通知服务端吊销 token（失败不阻塞），再清本地状态 */
  async function logout(): Promise<void> {
    if (loggedIn() || refreshToken.value) {
      try {
        await logoutApi()
      } catch {
        // 网络异常或令牌已失效时仍完成本地登出
      }
    }
    clearLocal()
  }

  return {
    token,
    refreshToken,
    nickname,
    avatar,
    profileLoaded,
    loggedIn,
    applySession,
    login,
    loadProfile,
    clearLocal,
    logout,
  }
})