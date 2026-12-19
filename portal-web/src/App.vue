<template>
  <router-view />
</template>

<script setup lang="ts">
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { useSiteStore } from '@/store/site'
import { useUserStore } from '@/store/user'
import { applyDocumentTitle } from '@/router'

/** 应用启动即拉取站点信息（公开接口），供布局、首页、浏览器标题全局联动 */
const router = useRouter()
const siteStore = useSiteStore()
const userStore = useUserStore()

onMounted(async () => {
  await siteStore.load()
  applyDocumentTitle(router.currentRoute.value)
  // 已登录时同步一次个人资料，保证刷新页面后侧栏/顶栏昵称与头像为最新值
  if (userStore.loggedIn()) {
    userStore.loadProfile().catch(() => {})
  }
})
</script>