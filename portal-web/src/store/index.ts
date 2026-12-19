import { createPinia } from 'pinia'

/** 单实例 Pinia，供 main.ts、路由守卫等 setup 外部使用 */
export const pinia = createPinia()