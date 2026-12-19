<template>
  <div class="portal">
    <aside class="side">
      <RouterLink to="/" class="brand">
        <span class="logo">轻</span>
        <span class="brand-name">轻悦智学</span>
      </RouterLink>
      <nav class="side-nav" aria-label="主导航">
        <RouterLink
          v-for="item in navItems"
          :key="item.path"
          :to="item.path"
          class="nav-item"
          :class="{ active: isActive(item) }"
        >
          <el-icon :size="19"><component :is="item.icon" /></el-icon>
          <span>{{ item.label }}</span>
        </RouterLink>
      </nav>
      <div class="side-user">
        <template v-if="userStore.loggedIn()">
          <b class="user-name">{{ userStore.nickname || '学员' }}</b>
          <button class="btn tiny" type="button" @click="logout">退出登录</button>
        </template>
        <template v-else>
          <span class="muted small">游客模式</span>
          <button class="btn tiny" type="button" @click="router.push('/auth/login')">登录 / 注册</button>
        </template>
      </div>
    </aside>

    <div class="main">
      <header class="topbar" :class="{ 'topbar-home': isHome }">
        <RouterLink to="/" class="topbar-brand">
          <span class="logo">轻</span>
          <span class="brand-name">轻悦智学</span>
        </RouterLink>
        <div v-if="!isHome" class="topbar-title">{{ pageTitle }}</div>
        <button class="topbar-user" type="button" @click="router.push(userStore.loggedIn() ? '/profile' : '/auth/login')">
          <el-icon :size="16"><User /></el-icon>
          <span>{{ userStore.loggedIn() ? userStore.nickname || '我的' : '登录' }}</span>
        </button>
      </header>
      <main class="page">
        <RouterView />
      </main>
    </div>

    <nav class="tabbar" aria-label="主导航">
      <RouterLink
        v-for="item in navItems"
        :key="item.path"
        :to="item.path"
        class="tabbar-item"
        :class="{ active: isActive(item) }"
      >
        <el-icon :size="20"><component :is="item.icon" /></el-icon>
        <span>{{ item.label }}</span>
      </RouterLink>
    </nav>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { Component } from 'vue'
import { ElMessageBox } from 'element-plus'
import {
  ChatDotRound,
  EditPen,
  Guide,
  HomeFilled,
  User,
} from '@element-plus/icons-vue'
import { useUserStore } from '@/store/user'

/**
 * 学员端主布局（需求 3.8 五大一级入口）：桌面为左侧导航 + 顶栏，
 * 移动端为顶栏 + 底部标签栏（单套响应式）。
 */
const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

interface NavItem {
  path: string
  label: string
  icon: Component
  /** 归入该一级入口的页面路径前缀 */
  match: string[]
}

const navItems: NavItem[] = [
  { path: '/', label: '首页', icon: HomeFilled, match: ['/'] },
  { path: '/routes', label: '学习路线', icon: Guide, match: ['/routes'] },
  { path: '/questions', label: '题库', icon: EditPen, match: ['/questions', '/practice', '/wrong-book'] },
  { path: '/interview', label: 'AI 面试', icon: ChatDotRound, match: ['/interview'] },
  { path: '/profile', label: '我的', icon: User, match: ['/profile'] },
]

const isHome = computed(() => route.path === '/')
const pageTitle = computed(() => (route.meta.title as string | undefined) ?? '')

function isActive(item: NavItem): boolean {
  return item.match.some((prefix) => route.path === prefix || route.path.startsWith(`${prefix}/`))
}

function logout(): void {
  ElMessageBox.confirm('退出后需要重新登录；本机的练习进度存档不会丢失。', '退出登录？', {
    confirmButtonText: '退出',
    cancelButtonText: '取消',
    type: 'warning',
  })
    .then(() => {
      userStore.logout()
      router.push('/')
    })
    .catch(() => {})
}
</script>

<style scoped>
.portal {
  min-height: 100vh;
}

/* ===== 桌面侧边栏 ===== */
.side {
  position: fixed;
  top: 0;
  bottom: 0;
  left: 0;
  width: var(--side-w);
  z-index: 50;
  background: #fff;
  border-right: 1px solid var(--line);
  display: flex;
  flex-direction: column;
  padding: 16px 12px;
  overflow-y: auto;
}
.brand {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 4px 8px 18px;
  font-weight: 800;
  font-size: 15.5px;
  white-space: nowrap;
}
.logo {
  width: 32px;
  height: 32px;
  border-radius: 9px;
  flex-shrink: 0;
  background: linear-gradient(135deg, #14b8a6, #22d3ee);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 800;
}
.side-nav {
  display: flex;
  flex-direction: column;
  gap: 2px;
}
.nav-item {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 9px;
  font-size: 14px;
  color: #414958;
  transition: 0.12s;
}
.nav-item:hover {
  background: #f4f6fc;
}
.nav-item.active {
  background: var(--primary-soft);
  color: var(--primary-deep);
  font-weight: 600;
}
.nav-item .el-icon {
  flex-shrink: 0;
}
.side-user {
  margin-top: auto;
  padding: 14px 6px 4px;
  border-top: 1px solid var(--line);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 6px;
  font-size: 13px;
}

/* ===== 主区域 ===== */
.main {
  margin-left: var(--side-w);
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}
.topbar {
  position: sticky;
  top: 0;
  z-index: 30;
  height: var(--top-h);
  background: rgba(255, 255, 255, 0.95);
  backdrop-filter: blur(8px);
  border-bottom: 1px solid var(--line);
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 0 24px;
}
/* 首页桌面端不显示顶栏，Hero 直接起屏 */
.topbar-home {
  display: none;
}
.topbar-brand {
  display: none;
  align-items: center;
  gap: 8px;
  font-weight: 800;
  font-size: 15px;
  white-space: nowrap;
}
.topbar-title {
  font-weight: 700;
  font-size: 16px;
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.topbar-user {
  display: none;
  align-items: center;
  gap: 4px;
  border: none;
  background: none;
  color: var(--muted);
  font-size: 13px;
  padding: 6px 8px;
  border-radius: 8px;
  white-space: nowrap;
}
.page {
  flex: 1;
  width: 100%;
  max-width: 1440px;
  margin: 0 auto;
  padding: 24px 36px 56px;
  min-width: 0;
}

/* ===== 移动端底部标签栏 ===== */
.tabbar {
  display: none;
}

@media (max-width: 1100px) {
  .page {
    padding: 20px 20px 48px;
  }
}

@media (max-width: 760px) {
  .side {
    display: none;
  }
  .main {
    margin-left: 0;
  }
  .topbar,
  .topbar-home {
    display: flex;
    padding: 0 14px;
  }
  .topbar-brand,
  .topbar-user {
    display: flex;
  }
  .page {
    padding: 16px 14px calc(var(--tabbar-h) + 24px + env(safe-area-inset-bottom));
  }
  .tabbar {
    display: flex;
    position: fixed;
    left: 0;
    right: 0;
    bottom: 0;
    z-index: 60;
    height: calc(var(--tabbar-h) + env(safe-area-inset-bottom));
    padding-bottom: env(safe-area-inset-bottom);
    background: #fff;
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
    font-weight: 600;
  }
}
</style>
