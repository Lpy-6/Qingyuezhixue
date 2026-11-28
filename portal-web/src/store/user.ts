import { defineStore } from 'pinia'
import { ref } from 'vue'
import { clearToken, getToken } from '@/api/request'

/** 学员登录态（双端令牌互不通用）。接口接入后补充用户信息加载。 */
export const useUserStore = defineStore('user', () => {
  const token = ref<string | null>(getToken())
  const nickname = ref('')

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
