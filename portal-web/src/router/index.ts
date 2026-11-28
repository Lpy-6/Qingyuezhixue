import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import { useUserStore } from '@/store/user'

/**
 * 路由分区（架构 3.3）：公开区（首页/登录注册/协议）与登录区（刷题/错题本/
 * 专项重练/路线/AI面试/个人中心）。views 各模块页面随业务接入逐步补齐。
 */
const routes: RouteRecordRaw[] = [
  { path: '/', name: 'home', component: () => import('@/views/home/Index.vue'), meta: { public: true } },
  { path: '/auth/login', name: 'login', component: () => import('@/views/auth/Login.vue'), meta: { public: true } },
  { path: '/auth/register', name: 'register', component: () => import('@/views/auth/Register.vue'), meta: { public: true } },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
})

router.beforeEach((to) => {
  const userStore = useUserStore()
  if (!to.meta.public && !userStore.loggedIn()) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
  return true
})

export default router
