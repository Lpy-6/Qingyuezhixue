<template>
  <div class="layout" :class="{ collapsed }">
    <aside class="side">
      <div class="brand">
        <img v-if="brandLogo" :src="brandLogo" class="logo logo-img" alt="平台 Logo" />
        <span v-else class="logo">轻</span>
        <span v-show="!collapsed" class="brand-name">{{ brandName }}</span>
      </div>
      <el-menu
        :default-active="activeMenu"
        :default-openeds="openGroups"
        :collapse="collapsed"
        :collapse-transition="false"
        router
        class="side-menu"
      >
        <el-menu-item index="/dashboard">
          <el-icon><DataBoard /></el-icon>
          <template #title>数据看板</template>
        </el-menu-item>
        <el-sub-menu v-if="can('subject:view') || can('course:view') || can('route:view') || can('question:view') || can('interview_bank:view') || can('knowledge:view') || can('interview_template:view') || can('dimension:view')" index="content">
          <template #title>
            <el-icon><Folder /></el-icon>
            <span>内容管理</span>
          </template>
          <el-menu-item v-if="can('subject:view')" index="/content/subject">
            <el-icon><Reading /></el-icon>
            <template #title>学科管理</template>
          </el-menu-item>
          <el-menu-item v-if="can('course:view')" index="/content/courses">
            <el-icon><VideoPlay /></el-icon>
            <template #title>B站课程库</template>
          </el-menu-item>
          <el-menu-item v-if="can('route:view')" index="/content/routes">
            <el-icon><Guide /></el-icon>
            <template #title>学习路线管理</template>
          </el-menu-item>
          <el-menu-item v-if="can('question:view')" index="/content/qbank">
            <el-icon><EditPen /></el-icon>
            <template #title>题库管理</template>
          </el-menu-item>
          <el-menu-item v-if="can('interview_bank:view')" index="/content/ibank">
            <el-icon><ChatDotRound /></el-icon>
            <template #title>面试题库管理</template>
          </el-menu-item>
          <el-menu-item v-if="can('knowledge:view')" index="/content/kptree">
            <el-icon><Share /></el-icon>
            <template #title>知识点树管理</template>
          </el-menu-item>
          <el-menu-item v-if="can('interview_template:view')" index="/content/templates">
            <el-icon><Operation /></el-icon>
            <template #title>面试模板管理</template>
          </el-menu-item>
          <el-menu-item v-if="can('dimension:view')" index="/content/dims">
            <el-icon><Aim /></el-icon>
            <template #title>维度字典管理</template>
          </el-menu-item>
        </el-sub-menu>
        <el-sub-menu v-if="can('student:view')" index="students">
          <template #title>
            <el-icon><UserFilled /></el-icon>
            <span>学员管理</span>
          </template>
          <el-menu-item index="/students">
            <el-icon><User /></el-icon>
            <template #title>学员管理</template>
          </el-menu-item>
        </el-sub-menu>
        <el-sub-menu v-if="can('user:view') || isSuperAdmin || can('system:log_view') || can('system:setting')" index="system">
          <template #title>
            <el-icon><Setting /></el-icon>
            <span>系统管理</span>
          </template>
          <el-menu-item v-if="can('user:view')" index="/system/users">
            <el-icon><Avatar /></el-icon>
            <template #title>用户管理</template>
          </el-menu-item>
          <el-menu-item v-if="isSuperAdmin" index="/system/roles">
            <el-icon><Lock /></el-icon>
            <template #title>角色管理</template>
          </el-menu-item>
          <el-menu-item v-if="can('system:log_view')" index="/system/logs">
            <el-icon><Document /></el-icon>
            <template #title>操作日志</template>
          </el-menu-item>
          <el-menu-item v-if="can('system:setting')" index="/system/settings">
            <el-icon><Tools /></el-icon>
            <template #title>系统设置</template>
          </el-menu-item>
        </el-sub-menu>
      </el-menu>
    </aside>
    <div class="main">
      <header class="topbar">
        <button class="tb-icon" :title="collapsed ? '展开菜单' : '折叠菜单'" @click="collapsed = !collapsed">
          <el-icon :size="18"><Expand v-if="collapsed" /><Fold v-else /></el-icon>
        </button>
        <div class="title">{{ pageTitle }}</div>
        <span class="role-tag">{{ roleLabel }}</span>
        <button class="tb-icon bell" title="通知（预留入口）" @click="onBell">
          <el-icon :size="18"><Bell /></el-icon>
          <span class="badge">0</span>
        </button>
        <el-dropdown trigger="click" @command="onUserCommand">
          <span class="userbox">
            <b>{{ userStore.username || '管理员' }}</b>
            <span class="caret">▾</span>
          </span>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="front">返回前台</el-dropdown-item>
              <el-dropdown-item command="logout">退出登录</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </header>
      <main class="view">
        <router-view />
      </main>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Aim,
  Avatar,
  Bell,
  ChatDotRound,
  DataBoard,
  Document,
  EditPen,
  Expand,
  Folder,
  Fold,
  Guide,
  Lock,
  Operation,
  Reading,
  Setting,
  Share,
  Tools,
  User,
  UserFilled,
  VideoPlay,
} from '@element-plus/icons-vue'
import { useUserStore } from '@/store/user'
import { adminLogout } from '@/api/auth'
import { getSettings } from '@/api/setting'
import { SETTINGS_UPDATED_EVENT, type SettingsPayload } from '@/settings-events'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const collapsed = ref(false)
// 分组子菜单默认全部展开，可点击组标题收起
const openGroups = ['content', 'students', 'system']
const activeMenu = computed(() => route.path)
const pageTitle = computed(() => (route.meta.title as string | undefined) ?? '管理后台')

/** 菜单/按钮按权限码渲染（结论 110）；超管全通过 */
function can(code: string): boolean {
  return userStore.hasPermission(code)
}
const isSuperAdmin = computed(() => userStore.isSuperAdmin())

const ROLE_LABELS: Record<string, string> = {
  super_admin: '超级管理员',
  content_reviewer: '内容审核',
  operator: '运营人员',
  teacher: '老师',
}
const roleLabel = computed(() => ROLE_LABELS[userStore.roleCode] ?? userStore.roleCode ?? '管理员')

// 品牌名/Logo/标题随系统设置联动（A-ST01 登录即可读取）
const brandName = ref('轻悦智学')
const brandLogo = ref('')

function applySiteName(event: Event): void {
  const payload = (event as CustomEvent<SettingsPayload | undefined>).detail
  if (!payload?.siteName) return
  brandName.value = payload.siteName
  brandLogo.value = payload.logoUrl ?? ''
  document.title = `${payload.siteName} · 管理后台`
}

onMounted(async () => {
  window.addEventListener(SETTINGS_UPDATED_EVENT, applySiteName)
  try {
    applySiteName(new CustomEvent(SETTINGS_UPDATED_EVENT, { detail: await getSettings() }))
  } catch {
    // 拉取失败不影响框架渲染，保持默认品牌名
  }
})
onBeforeUnmount(() => {
  window.removeEventListener(SETTINGS_UPDATED_EVENT, applySiteName)
})

function onBell(): void {
  ElMessage.info('通知铃铛为预留入口（本期无站内消息流程，角标按 0 处理）')
}

function onUserCommand(command: string): void {
  if (command === 'logout') {
    ElMessageBox.confirm('退出后将返回后台登录页。', '退出登录？', {
      confirmButtonText: '退出',
      cancelButtonText: '取消',
      type: 'warning',
    }).then(async () => {
      // 先失效服务端会话（幂等、尽力而为），再清本地登录态
      await adminLogout()
      userStore.logout()
      router.push({ name: 'login' })
    }).catch(() => {})
    return
  }
  const portalUrl = import.meta.env.VITE_PORTAL_URL as string | undefined
  if (portalUrl) {
    window.location.href = portalUrl
  } else {
    ElMessage.info('前台入口待联调（可通过 VITE_PORTAL_URL 配置）')
  }
}
</script>

<style scoped>
.layout {
  display: flex;
  height: 100vh;
  min-width: 0;
}

/* ===== 侧边栏（对齐原型 #sidebar / #sidebar.collapsed） ===== */
.side {
  width: var(--side-w);
  background: #fff;
  border-right: 1px solid var(--line);
  padding: 14px 10px;
  overflow-y: auto;
  overflow-x: hidden;
  flex-shrink: 0;
  transition: width 0.3s ease, padding 0.3s ease;
}
.layout.collapsed .side {
  width: 64px;
  padding: 14px 6px;
}
.brand {
  display: flex;
  align-items: center;
  gap: 9px;
  padding: 6px 10px 16px;
  font-weight: 800;
  font-size: 15.5px;
  white-space: nowrap;
}
.brand .logo {
  width: 32px;
  height: 32px;
  border-radius: 9px;
  background: linear-gradient(135deg, #34d399, #22d3ee);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  flex-shrink: 0;
}
.brand .logo-img {
  object-fit: cover;
  background: #f5f7fb;
}
.layout.collapsed .brand {
  justify-content: center;
  padding-left: 0;
  padding-right: 0;
}
.layout.collapsed .brand-name {
  display: none;
}
.side-menu {
  border-right: none;
  background: transparent;
}
.side-menu:not(.el-menu--collapse) {
  width: 100%;
}
/* 菜单项对齐原型 .side-item：圆角、13.5px、浅蓝 active */
.side-menu :deep(.el-menu-item) {
  height: 40px;
  line-height: 40px;
  border-radius: 9px;
  font-size: 13.5px;
  color: #414958;
  margin-bottom: 2px;
}
.side-menu :deep(.el-menu-item:hover),
.side-menu :deep(.el-sub-menu__title:hover) {
  background: #f4f6fc;
}
.side-menu :deep(.el-sub-menu__title) {
  height: 40px;
  line-height: 40px;
  border-radius: 9px;
  font-size: 13.5px;
  color: #414958;
}
.side-menu :deep(.el-menu-item.is-active) {
  background: var(--primary-soft);
  color: var(--primary-deep);
  font-weight: 600;
}

/* ===== 主区域（对齐原型 #main / #topbar / #view） ===== */
.main {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}
.topbar {
  height: var(--top-h);
  background: #fff;
  border-bottom: 1px solid var(--line);
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 0 22px;
  flex-shrink: 0;
}
.tb-icon {
  border: none;
  background: none;
  color: var(--muted);
  width: 34px;
  height: 34px;
  border-radius: 9px;
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
}
.tb-icon:hover {
  background: #f4f6fc;
  color: var(--primary);
}
.title {
  font-size: 16px;
  font-weight: 700;
  flex: 1;
}
.role-tag {
  font-size: 11px;
  padding: 2px 9px;
  border-radius: 7px;
  background: var(--primary-soft);
  color: var(--primary-deep);
}
.bell .badge {
  position: absolute;
  top: 2px;
  right: 2px;
  min-width: 15px;
  height: 15px;
  border-radius: 8px;
  background: var(--bad);
  color: #fff;
  font-size: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 3px;
}
.userbox {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--muted);
  font-size: 13px;
  cursor: pointer;
  padding: 6px 10px;
  border-radius: 9px;
  outline: none;
}
.userbox:hover {
  background: #f4f6fc;
}
.userbox b {
  color: var(--text);
}
.caret {
  color: var(--muted);
  font-size: 11px;
}
.view {
  padding: 20px 22px 40px;
  flex: 1;
  overflow-y: auto;
}
</style>
