<template>
  <div class="portal">
    <!-- 顶部横向导航（参考现代 SaaS/Canva 式悬浮大菜单）：首页首屏透明融入渐变 Hero -->
    <header class="nav-header" :class="{ solid: headerSolid }">
      <div class="nav-inner">
        <RouterLink to="/" class="brand" aria-label="返回首页">
          <img v-if="siteStore.logoUrl" :src="siteStore.logoUrl" class="logo logo-img" alt="平台 Logo" />
          <span v-else class="logo">{{ brandMark }}</span>
          <span class="brand-name">{{ siteStore.siteName }}</span>
        </RouterLink>

        <nav class="top-nav" aria-label="主导航">
          <div
            v-for="item in navItems"
            :key="item.key"
            class="nav-entry"
            @mouseenter="onEnter(item)"
            @mouseleave="onLeave"
          >
            <RouterLink
              :to="item.path"
              class="nav-link"
              :class="{ active: isActive(item) }"
              @click="activeMenu = null"
            >
              {{ item.label }}
              <el-icon v-if="item.columns" class="nav-caret" :size="12"><ArrowDown /></el-icon>
            </RouterLink>

            <!-- 悬浮大菜单面板 -->
            <transition name="menu-pop">
              <div
                v-if="item.columns && activeMenu === item.key"
                class="mega-panel"
                :class="{ narrow: item.columns.length === 1 }"
              >
                <div v-for="column in item.columns" :key="column.title" class="menu-col">
                  <div class="menu-col-title">{{ column.title }}</div>
                  <RouterLink
                    v-for="entry in column.items"
                    :key="entry.path + entry.name"
                    :to="entry.path"
                    class="menu-item"
                    @click="activeMenu = null"
                  >
                    <span class="menu-icon" :class="`tone-${entry.tone}`">
                      <el-icon :size="18"><component :is="entry.icon" /></el-icon>
                    </span>
                    <span class="menu-text">
                      <b>{{ entry.name }}</b>
                      <span>{{ entry.desc }}</span>
                    </span>
                  </RouterLink>
                </div>
              </div>
            </transition>
          </div>
        </nav>

        <div class="nav-actions">
          <template v-if="userStore.loggedIn()">
            <RouterLink to="/profile" class="user-chip">
              <img
                v-if="userStore.avatar || siteStore.defaultAvatar"
                :src="userStore.avatar || siteStore.defaultAvatar"
                class="user-avatar"
                alt="头像"
              />
              <span v-else class="user-avatar fallback">{{ (userStore.nickname || '学').slice(0, 1) }}</span>
              <span class="user-name">{{ userStore.nickname || '学员' }}</span>
            </RouterLink>
            <button class="pill-btn ghost" type="button" @click="logout">退出登录</button>
          </template>
          <template v-else>
            <RouterLink to="/auth/register" class="pill-btn outline">注册</RouterLink>
            <RouterLink :to="{ path: '/auth/login', query: route.fullPath !== '/' ? { redirect: route.fullPath } : {} }" class="pill-btn solid">
              登录
            </RouterLink>
          </template>
        </div>

        <!-- 移动端右侧（桌面隐藏） -->
        <div class="mobile-actions">
          <RouterLink v-if="userStore.loggedIn()" to="/profile" class="user-chip icon-only" aria-label="个人中心">
            <img
              v-if="userStore.avatar || siteStore.defaultAvatar"
              :src="userStore.avatar || siteStore.defaultAvatar"
              class="user-avatar"
              alt="头像"
            />
            <span v-else class="user-avatar fallback">{{ (userStore.nickname || '学').slice(0, 1) }}</span>
          </RouterLink>
          <RouterLink v-else to="/auth/login" class="pill-btn solid sm">登录</RouterLink>
        </div>
      </div>
    </header>

    <div class="main">
      <main class="page" :class="{ 'page-home': isHome }">
        <RouterView />
      </main>
    </div>

    <!-- 移动端底部标签栏 -->
    <nav class="tabbar" aria-label="主导航">
      <RouterLink
        v-for="item in tabItems"
        :key="item.key"
        :to="item.path"
        class="tabbar-item"
        :class="{ active: isActive(item) }"
      >
        <el-icon :size="21"><component :is="item.icon" /></el-icon>
        <span>{{ item.label }}</span>
      </RouterLink>
    </nav>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { Component } from 'vue'
import { ElMessageBox } from 'element-plus'
import {
  ArrowDown,
  ChatDotRound,
  Collection,
  EditPen,
  Guide,
  HomeFilled,
  Notebook,
  Reading,
  Tickets,
  User,
} from '@element-plus/icons-vue'
import { useUserStore } from '@/store/user'
import { useSiteStore } from '@/store/site'

/**
 * 学员端主布局（需求 3.8 五大一级入口）：
 * 桌面端为参考现代官网的顶部横向导航 + 悬浮大菜单；首页首屏导航透明融入渐变 Hero，滚动或进入功能页转为白底。
 * 移动端（≤760px）为顶栏 + 底部标签栏。
 */
type Tone = 'mint' | 'sky' | 'violet' | 'amber' | 'coral'

interface MenuEntry {
  name: string
  desc: string
  path: string
  icon: Component
  tone: Tone
}

interface NavItem {
  key: string
  path: string
  label: string
  icon: Component
  /** 归入该一级入口的页面路径前缀 */
  match: string[]
  columns?: { title: string; items: MenuEntry[] }[]
}

const navItems: NavItem[] = [
  { key: 'home', path: '/', label: '首页', icon: HomeFilled, match: ['/'] },
  {
    key: 'routes',
    path: '/routes',
    label: '学习路线',
    icon: Guide,
    match: ['/routes'],
    columns: [
      {
        title: '学习规划',
        items: [
          { name: '学习路线总览', desc: '按学科查看分阶段路线', path: '/routes', icon: Guide, tone: 'mint' },
          { name: '学习记录', desc: '已学课程与打卡足迹', path: '/profile/study', icon: Tickets, tone: 'sky' },
        ],
      },
      {
        title: '配套练习',
        items: [
          { name: '学科题库', desc: '按学科阶段浏览题目', path: '/questions', icon: Reading, tone: 'violet' },
          { name: 'AI 模拟面试', desc: '边学边测，查漏补缺', path: '/interview', icon: ChatDotRound, tone: 'amber' },
        ],
      },
    ],
  },
  {
    key: 'questions',
    path: '/questions',
    label: '题库',
    icon: EditPen,
    match: ['/questions', '/practice', '/wrong-book'],
    columns: [
      {
        title: '题库与刷题',
        items: [
          { name: '学科题库', desc: '四种题型 · 按阶段筛选', path: '/questions', icon: Reading, tone: 'mint' },
          { name: '刷题练习', desc: '随机组卷 · 即时判分', path: '/practice?mode=random', icon: EditPen, tone: 'sky' },
          { name: '错题本', desc: '错题归集 · 专项重练', path: '/wrong-book', icon: Collection, tone: 'coral' },
        ],
      },
    ],
  },
  {
    key: 'interview',
    path: '/interview',
    label: 'AI 面试',
    icon: ChatDotRound,
    match: ['/interview'],
    columns: [
      {
        title: 'AI 模拟面试',
        items: [
          { name: '开始模拟面试', desc: '挑选模板与难度，逐题对话', path: '/interview', icon: ChatDotRound, tone: 'mint' },
          { name: '面试记录', desc: '历史评分与六维报告', path: '/interview/records', icon: Notebook, tone: 'violet' },
        ],
      },
    ],
  },
  {
    key: 'profile',
    path: '/profile',
    label: '我的',
    icon: User,
    match: ['/profile'],
    columns: [
      {
        title: '个人中心',
        items: [
          { name: '个人资料', desc: '资料、账号安全与学习统计', path: '/profile', icon: User, tone: 'mint' },
          { name: '学习记录', desc: '练习与学习足迹', path: '/profile/study', icon: Tickets, tone: 'sky' },
          { name: '错题本', desc: '待复习错题一目了然', path: '/wrong-book', icon: Collection, tone: 'coral' },
          { name: '面试记录', desc: '回看每一次 AI 面试', path: '/interview/records', icon: Notebook, tone: 'amber' },
        ],
      },
    ],
  },
]

const tabItems = navItems.map((item) => ({
  key: item.key,
  path: item.path,
  label: item.label,
  icon: item.icon,
  match: item.match,
}))

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()
// 品牌名与 Logo 来自管理端系统设置（P-H04），未设置 Logo 时用名称首字占位
const siteStore = useSiteStore()
const brandMark = computed(() => siteStore.siteName.slice(0, 1) || '轻')

const isHome = computed(() => route.path === '/')
const scrolled = ref(false)
const activeMenu = ref<string | null>(null)

// 首页首屏导航透明融入渐变 Hero；滚动后或进入功能页转为白底
const headerSolid = computed(() => !isHome.value || scrolled.value)

function onScroll(): void {
  scrolled.value = window.scrollY > 16
}

onMounted(() => {
  onScroll()
  window.addEventListener('scroll', onScroll, { passive: true })
})
onBeforeUnmount(() => window.removeEventListener('scroll', onScroll))

watch(
  () => route.fullPath,
  () => {
    activeMenu.value = null
  },
)

function onEnter(item: NavItem): void {
  if (item.columns?.length) activeMenu.value = item.key
}

function onLeave(): void {
  activeMenu.value = null
}

function isActive(item: { key: string; match: string[] }): boolean {
  if (item.key === 'home') return route.path === '/'
  return item.match.some((prefix) => route.path === prefix || route.path.startsWith(`${prefix}/`))
}

async function logout(): Promise<void> {
  try {
    await ElMessageBox.confirm('退出后需要重新登录；你的学习进度存档不会丢失。', '退出登录？', {
      confirmButtonText: '退出',
      cancelButtonText: '取消',
      type: 'warning',
    })
  } catch {
    return
  }
  await userStore.logout()
  router.push('/')
}
</script>

<style scoped>
.portal {
  min-height: 100vh;
}

/* ===== 顶部导航 ===== */
.nav-header {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 100;
  height: var(--top-h);
  color: #fff;
  background: transparent;
  border-bottom: 1px solid transparent;
  transition: background 0.22s, color 0.22s, box-shadow 0.22s, border-color 0.22s;
}
.nav-header.solid {
  color: var(--text);
  background: rgba(255, 255, 255, 0.92);
  backdrop-filter: blur(14px);
  border-bottom-color: var(--line);
  box-shadow: 0 6px 24px rgba(15, 80, 72, 0.06);
}
.nav-inner {
  max-width: 1320px;
  height: 100%;
  margin: 0 auto;
  padding: 0 32px;
  display: flex;
  align-items: center;
  gap: 28px;
}
.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  font-weight: 800;
  font-size: 17px;
  white-space: nowrap;
  flex-shrink: 0;
  letter-spacing: 0.3px;
}
.logo {
  width: 36px;
  height: 36px;
  border-radius: 11px;
  flex-shrink: 0;
  background: linear-gradient(135deg, #14b8a6, #22d3ee);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 15px;
  font-weight: 800;
  box-shadow: 0 6px 14px rgba(20, 184, 166, 0.28);
}
.logo-img {
  object-fit: cover;
  background: #fff;
  padding: 0;
  box-shadow: 0 4px 12px rgba(10, 60, 54, 0.16);
}
.top-nav {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 0 auto;
}
.nav-entry {
  position: static;
  flex-shrink: 0;
}
.nav-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 40px;
  padding: 0 16px;
  border-radius: 999px;
  font-size: 14.5px;
  font-weight: 600;
  white-space: nowrap;
  opacity: 0.92;
  transition: 0.16s;
}
.nav-link:hover {
  background: rgba(255, 255, 255, 0.18);
  opacity: 1;
}
.nav-link.active {
  opacity: 1;
  background: rgba(255, 255, 255, 0.22);
}
.nav-header.solid .nav-link:hover {
  background: var(--primary-soft);
  color: var(--primary-deep);
}
.nav-header.solid .nav-link.active {
  background: var(--primary-soft);
  color: var(--primary-deep);
}
.nav-caret {
  opacity: 0.8;
  transition: transform 0.18s;
}
.nav-entry:hover .nav-caret {
  transform: rotate(180deg);
}

/* ===== 悬浮大菜单（白底圆角面板，参考图核心识别点） ===== */
.mega-panel {
  position: absolute;
  top: calc(var(--top-h) - 6px);
  left: 50%;
  transform: translateX(-50%);
  width: min(860px, calc(100vw - 48px));
  padding: 24px 26px;
  border-radius: 24px;
  background: #fff;
  color: var(--text);
  border: 1px solid rgba(226, 240, 235, 0.9);
  box-shadow: 0 30px 70px rgba(10, 70, 62, 0.18), 0 4px 14px rgba(10, 70, 62, 0.06);
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px 28px;
}
.mega-panel.narrow {
  width: min(340px, calc(100vw - 48px));
  grid-template-columns: 1fr;
}
.menu-col-title {
  font-size: 12.5px;
  font-weight: 700;
  color: var(--muted);
  padding: 4px 10px 10px;
  letter-spacing: 0.4px;
}
.menu-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px;
  border-radius: 14px;
  transition: 0.15s;
}
.menu-item:hover {
  background: #f2fbf8;
}
.menu-icon {
  width: 42px;
  height: 42px;
  border-radius: 13px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  color: #fff;
  box-shadow: 0 6px 14px rgba(15, 80, 72, 0.12);
}
.menu-icon.tone-mint {
  background: linear-gradient(135deg, #14b8a6, #2dd4bf);
}
.menu-icon.tone-sky {
  background: linear-gradient(135deg, #0ea5e9, #38bdf8);
}
.menu-icon.tone-violet {
  background: linear-gradient(135deg, #6366f1, #8b5cf6);
}
.menu-icon.tone-amber {
  background: linear-gradient(135deg, #f59e0b, #fbbf24);
}
.menu-icon.tone-coral {
  background: linear-gradient(135deg, #f43f5e, #fb7185);
}
.menu-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
  line-height: 1.4;
}
.menu-text b {
  font-size: 14.5px;
  font-weight: 700;
  color: var(--text);
}
.menu-item:hover .menu-text b {
  color: var(--primary-deep);
}
.menu-text span {
  font-size: 12.5px;
  color: var(--muted);
  margin-top: 2px;
}
.menu-pop-enter-active,
.menu-pop-leave-active {
  transition: opacity 0.16s ease, transform 0.16s ease;
}
.menu-pop-enter-from,
.menu-pop-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(-8px);
}

/* ===== 右侧操作区 ===== */
.nav-actions {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}
.pill-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 38px;
  padding: 0 20px;
  border-radius: 999px;
  font-size: 14px;
  font-weight: 700;
  border: 1px solid transparent;
  transition: 0.18s;
  white-space: nowrap;
}
.pill-btn.sm {
  height: 34px;
  padding: 0 16px;
  font-size: 13px;
}
.pill-btn.outline {
  border-color: rgba(255, 255, 255, 0.55);
  color: #fff;
  background: rgba(255, 255, 255, 0.08);
}
.pill-btn.outline:hover {
  background: rgba(255, 255, 255, 0.2);
}
.pill-btn.solid {
  background: #fff;
  color: var(--primary-deep);
  box-shadow: 0 6px 18px rgba(6, 78, 70, 0.16);
}
.pill-btn.solid:hover {
  transform: translateY(-1px);
  box-shadow: 0 10px 22px rgba(6, 78, 70, 0.22);
}
.nav-header.solid .pill-btn.outline {
  border-color: var(--line);
  color: var(--text);
  background: #fff;
}
.nav-header.solid .pill-btn.outline:hover {
  border-color: var(--primary);
  color: var(--primary-deep);
}
.nav-header.solid .pill-btn.solid {
  background: linear-gradient(135deg, #14b8a6, #2dd4bf);
  color: #fff;
  box-shadow: 0 6px 16px rgba(20, 184, 166, 0.26);
}
.pill-btn.ghost {
  background: rgba(255, 255, 255, 0.12);
  border-color: rgba(255, 255, 255, 0.4);
  color: #fff;
  height: 36px;
  padding: 0 15px;
  font-size: 13px;
}
.pill-btn.ghost:hover {
  background: rgba(255, 255, 255, 0.24);
}
.nav-header.solid .pill-btn.ghost {
  background: transparent;
  border-color: var(--line);
  color: var(--muted);
}
.nav-header.solid .pill-btn.ghost:hover {
  border-color: var(--primary);
  color: var(--primary-deep);
}
.user-chip {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  max-width: 190px;
  height: 40px;
  padding: 0 14px 0 5px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.16);
  border: 1px solid rgba(255, 255, 255, 0.34);
  color: #fff;
  font-size: 13.5px;
  font-weight: 600;
  transition: 0.16s;
}
.user-chip:hover {
  background: rgba(255, 255, 255, 0.26);
}
.nav-header.solid .user-chip {
  background: #f2fbf8;
  border-color: var(--line);
  color: var(--text);
}
.nav-header.solid .user-chip:hover {
  border-color: var(--primary);
}
.user-chip.icon-only {
  padding: 3px;
  width: 38px;
  height: 38px;
  justify-content: center;
}
.user-avatar {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
  background: #fff;
  box-shadow: 0 2px 6px rgba(10, 60, 54, 0.12);
}
.user-avatar.fallback {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 12px;
  font-weight: 800;
  color: var(--primary-deep);
  background: linear-gradient(160deg, #e7f8f4, #d9f3fa);
}
.user-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.mobile-actions {
  display: none;
  align-items: center;
  gap: 8px;
  margin-left: auto;
}

/* ===== 主区域 ===== */
.main {
  padding-top: var(--top-h);
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}
.page {
  flex: 1;
  width: 100%;
  max-width: 1240px;
  margin: 0 auto;
  padding: 28px 24px 64px;
  min-width: 0;
}
/* 首页：全宽铺满，由首页自行控制内部容器与全出血 Hero */
.page-home {
  max-width: none;
  padding: 0;
}

/* ===== 移动端底部标签栏 ===== */
.tabbar {
  display: none;
}

@media (max-width: 1080px) {
  .nav-inner {
    padding: 0 18px;
    gap: 10px;
  }
  .top-nav {
    gap: 2px;
  }
  .nav-link {
    padding: 0 10px;
    font-size: 13.5px;
  }
  .nav-actions {
    gap: 6px;
  }
  .pill-btn {
    padding: 0 15px;
    font-size: 13px;
  }
  .user-chip {
    max-width: 140px;
    padding: 0 10px 0 4px;
  }
}

@media (max-width: 900px) {
  .user-chip .user-name {
    display: none;
  }
  .nav-actions .user-chip {
    width: 38px;
    padding: 4px;
    justify-content: center;
  }
  .brand {
    font-size: 15px;
  }
  .logo {
    width: 32px;
    height: 32px;
  }
}

@media (max-width: 760px) {
  .top-nav,
  .nav-actions {
    display: none;
  }
  .mobile-actions {
    display: flex;
  }
  .nav-header,
  .nav-header.solid {
    color: var(--text);
    background: rgba(255, 255, 255, 0.94);
    backdrop-filter: blur(14px);
    border-bottom-color: var(--line);
  }
  .nav-inner {
    padding: 0 14px;
  }
  .brand {
    font-size: 15.5px;
  }
  .logo {
    width: 32px;
    height: 32px;
    border-radius: 10px;
    font-size: 13px;
  }
  .page {
    padding: 16px 14px calc(var(--tabbar-h) + 26px + env(safe-area-inset-bottom));
  }
  .page-home {
    padding: 0 0 calc(var(--tabbar-h) + 26px + env(safe-area-inset-bottom));
  }
  .tabbar {
    display: flex;
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 110;
    height: calc(var(--tabbar-h) + env(safe-area-inset-bottom));
    padding-bottom: env(safe-area-inset-bottom);
    background: rgba(255, 255, 255, 0.96);
    backdrop-filter: blur(12px);
    border-top: 1px solid var(--line);
  }
  .tabbar-item {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    font-size: 11px;
    color: var(--muted);
  }
  .tabbar-item.active {
    color: var(--primary);
    font-weight: 700;
  }
}
</style>