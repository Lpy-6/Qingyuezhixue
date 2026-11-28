import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'
import { useUserStore } from '@/store/user'
import AdminLayout from '@/layouts/AdminLayout.vue'

/**
 * 菜单按权限码动态渲染（结论 110）；路由 meta.permission 与菜单权限码一致，
 * 守卫做页面级拦截（直接输 URL 也重定向回看板），接口层 @PreAuthorize 兜底。
 */
const routes: RouteRecordRaw[] = [
  { path: '/login', name: 'login', component: () => import('@/views/login/Index.vue'), meta: { title: '登录' } },
  {
    path: '/',
    component: AdminLayout,
    children: [
      // 概览
      { path: '', redirect: '/dashboard' },
      { path: 'dashboard', name: 'dashboard', component: () => import('@/views/dashboard/Index.vue'), meta: { title: '数据看板' } },
      // 内容管理
      { path: 'content/subject', name: 'content-subject', component: () => import('@/views/content/Subject.vue'), meta: { title: '学科管理', permission: 'subject:view' } },
      { path: 'content/courses', name: 'content-courses', component: () => import('@/views/content/Courses.vue'), meta: { title: 'B站课程库', permission: 'course:view' } },
      { path: 'content/routes', name: 'content-routes', component: () => import('@/views/content/Routes.vue'), meta: { title: '学习路线管理', permission: 'route:view' } },
      { path: 'content/qbank', name: 'content-qbank', component: () => import('@/views/content/Qbank.vue'), meta: { title: '题库管理', permission: 'question:view' } },
      { path: 'content/ibank', name: 'content-ibank', component: () => import('@/views/content/Ibank.vue'), meta: { title: '面试题库管理', permission: 'interview_bank:view' } },
      { path: 'content/kptree', name: 'content-kptree', component: () => import('@/views/content/Kptree.vue'), meta: { title: '知识点树管理', permission: 'knowledge:view' } },
      { path: 'content/templates', name: 'content-templates', component: () => import('@/views/content/Templates.vue'), meta: { title: '面试模板管理', permission: 'interview_template:view' } },
      { path: 'content/dims', name: 'content-dims', component: () => import('@/views/content/Dims.vue'), meta: { title: '维度字典管理', permission: 'dimension:view' } },
      // 学员管理
      { path: 'students', name: 'students', component: () => import('@/views/student/Students.vue'), meta: { title: '学员管理', permission: 'student:view' } },
      // 系统管理
      { path: 'system/users', name: 'system-users', component: () => import('@/views/system/Users.vue'), meta: { title: '用户管理', permission: 'user:view' } },
      { path: 'system/roles', name: 'system-roles', component: () => import('@/views/system/Roles.vue'), meta: { title: '角色管理', superOnly: true } },
      { path: 'system/logs', name: 'system-logs', component: () => import('@/views/system/Logs.vue'), meta: { title: '操作日志', permission: 'system:log_view' } },
      { path: 'system/settings', name: 'system-settings', component: () => import('@/views/system/Settings.vue'), meta: { title: '系统设置', permission: 'system:setting' } },
    ],
  },
]

const router = createRouter({
  history: createWebHistory('/admin/'),
  routes,
})

router.beforeEach((to) => {
  const userStore = useUserStore()
  if (to.name !== 'login' && !userStore.loggedIn()) {
    return { name: 'login' }
  }
  // 角色管理仅内置超管可访问（04 §5.13：不设权限码，仅超管角色）
  if (to.meta.superOnly && !userStore.isSuperAdmin()) {
    return { name: 'dashboard' }
  }
  // 页面级权限码拦截（与菜单裁剪一致，直接输 URL 同样生效）
  const permission = to.meta.permission as string | undefined
  if (permission && !userStore.hasPermission(permission)) {
    return { name: 'dashboard' }
  }
  return true
})

export default router