import { defineStore } from 'pinia'
import { ref } from 'vue'
import { PORTAL_UNAUTHORIZED_EVENT, clearToken, getToken } from '@/api/request'

/** 学员登录态（双端令牌互不通用）。接口接入后补充用户信息加载。 */
export const useUserStore = defineStore('user', () => {
  const token = ref<string | null>(getToken())
  const nickname = ref('')

  // 请求拦截器遇到 401 时同步清空内存态，使依赖登录态的界面立即回到游客视图
  window.addEventListener(PORTAL_UNAUTHORIZED_EVENT, () => {
    token.value = null
  })

  function loggedIn(): boolean {
    return Boolean(token.value)
  }

  function login(newToken: string): void {
    token.value = newToken
  }

  function logout(): void {
    token.value = null
    clearToken()
  }

  return { token, nickname, loggedIn, login, logout }
})
