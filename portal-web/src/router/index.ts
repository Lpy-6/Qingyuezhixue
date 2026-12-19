import { createRouter, createWebHistory } from 'vue-router'
import type { RouteLocationNormalized, RouteRecordRaw } from 'vue-router'
import { pinia } from '@/store'
import { useUserStore } from '@/store/user'
import { useSiteStore } from '@/store/site'
import PortalLayout from '@/layouts/PortalLayout.vue'

/**
 * 路由分区（架构 3.3）：公开区（首页/学习路线/题库结构/登录注册/协议）与
 * 登录区（刷题/错题本/AI面试/个人中心）。未登录访问登录区跳登录页并带回跳地址。
 * 未开发页面以空占位组件承接，各模块开发时替换为真实页面。
 */
const routes: RouteRecordRaw[] = [
  {
    path: '/',
    component: PortalLayout,
    children: [
      { path: '', name: 'home', component: () => import('@/views/home/Index.vue'), meta: { public: true, title: '首页' } },
      { path: 'routes', name: 'routes', component: () => import('@/views/routes/Index.vue'), meta: { public: true, title: '学习路线' } },
      { path: 'questions', name: 'questions', component: () => import('@/views/questions/Index.vue'), meta: { public: true, title: '题库' } },
      { path: 'practice', name: 'practice', component: () => import('@/views/practice/Index.vue'), meta: { title: '刷题练习' } },
      { path: 'wrong-book', name: 'wrong-book', component: () => import('@/views/wrong-book/Index.vue'), meta: { title: '错题本' } },
      { path: 'interview', name: 'interview', component: () => import('@/views/interview/Index.vue'), meta: { title: 'AI 面试' } },
      { path: 'interview/records', name: 'interview-records', component: () => import('@/views/interview/Records.vue'), meta: { title: '面试记录' } },
      { path: 'profile', name: 'profile', component: () => import('@/views/profile/Index.vue'), meta: { title: '个人中心' } },
      { path: 'profile/study', name: 'profile-study', component: () => import('@/views/profile/Study.vue'), meta: { title: '学习记录' } },
    ],
  },
  { path: '/auth/login', name: 'login', component: () => import('@/views/auth/Login.vue'), meta: { public: true, title: '登录' } },
  { path: '/auth/register', name: 'register', component: () => import('@/views/auth/Register.vue'), meta: { public: true, title: '注册' } },
  { path: '/auth/forgot', name: 'forgot', component: () => import('@/views/auth/Forgot.vue'), meta: { public: true, title: '找回密码' } },
  { path: '/legal/user', name: 'legal-user', component: () => import('@/views/legal/User.vue'), meta: { public: true, title: '用户协议' } },
  { path: '/legal/privacy', name: 'legal-privacy', component: () => import('@/views/legal/Privacy.vue'), meta: { public: true, title: '隐私政策' } },
  { path: '/:pathMatch(.*)*', redirect: '/' },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior: () => ({ top: 0 }),
})

router.beforeEach((to) => {
  const userStore = useUserStore()
  if (!to.meta.public && !userStore.loggedIn()) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }
  return true
})

/** 浏览器标题使用管理端系统设置中的平台名称（P-H04），未加载时回退默认品牌 */
export function applyDocumentTitle(to: Pick<RouteLocationNormalized, 'meta'>): void {
  const siteName = useSiteStore(pinia).siteName
  const title = to.meta.title as string | undefined
  document.title = title ? `${title} · ${siteName}` : siteName
}

router.afterEach(applyDocumentTitle)

export default router
