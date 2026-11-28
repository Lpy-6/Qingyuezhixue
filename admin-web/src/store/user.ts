import { defineStore } from 'pinia'
import { ref } from 'vue'
import { clearToken, getToken } from '@/api/request'

const USERNAME_KEY = 'qingyue.admin.username'
const PERMS_KEY = 'qingyue.admin.permissions'
const ROLE_KEY = 'qingyue.admin.roleCode'

function loadPerms(): string[] {
  try {
    return JSON.parse(localStorage.getItem(PERMS_KEY) ?? '[]') as string[]
  } catch {
    return []
  }
}

/**
 * 管理员登录态、权限码与角色编码（结论 110：菜单与按钮按权限码渲染）。
 * 权限快照随登录落本地（由后端 JWT 签发），修改角色权限后重新登录生效。
 */
export const useUserStore = defineStore('user', () => {
  const token = ref<string | null>(getToken())
  const username = ref(localStorage.getItem(USERNAME_KEY) ?? '')
  const permissionCodes = ref<string[]>(loadPerms())
  const roleCode = ref(localStorage.getItem(ROLE_KEY) ?? '')

  function loggedIn(): boolean {
    return Boolean(token.value)
  }

  function login(newToken: string, name = '', perms: string[] = [], code = ''): void {
    token.value = newToken
    username.value = name
    permissionCodes.value = perms
    roleCode.value = code
    localStorage.setItem(USERNAME_KEY, name)
    localStorage.setItem(PERMS_KEY, JSON.stringify(perms))
    localStorage.setItem(ROLE_KEY, code)
  }

  /** 内置唯一超管（角色管理仅超管可访问，04 §5.13） */
  function isSuperAdmin(): boolean {
    return roleCode.value === 'super_admin'
  }

  function logout(): void {
    token.value = null
    username.value = ''
    permissionCodes.value = []
    roleCode.value = ''
    clearToken()
    localStorage.removeItem(USERNAME_KEY)
    localStorage.removeItem(PERMS_KEY)
    localStorage.removeItem(ROLE_KEY)
  }

  function hasPermission(code: string): boolean {
    return isSuperAdmin() || permissionCodes.value.includes(code)
  }

  return { token, username, permissionCodes, roleCode, loggedIn, login, logout, hasPermission, isSuperAdmin }
})