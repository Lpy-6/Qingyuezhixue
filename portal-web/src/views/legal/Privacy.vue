<template>
  <main class="legal">
    <header class="legal-bar">
      <button class="btn tiny" type="button" @click="goBack">返回</button>
      <span class="legal-brand">{{ siteStore.siteName }}</span>
    </header>
    <PagePlaceholder title="隐私政策" description="静态协议页，随账号模块开发并开放" />
  </main>
</template>

<script setup lang="ts">
import { useRouter } from 'vue-router'
import PagePlaceholder from '@/components/PagePlaceholder.vue'
import { useSiteStore } from '@/store/site'

const router = useRouter()
const siteStore = useSiteStore()

function goBack(): void {
  if (window.history.length > 1) {
    router.back()
  } else {
    router.push('/')
  }
}
</script>

<style scoped>
.legal {
  min-height: 100vh;
}
.legal-bar {
  height: var(--top-h);
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 0 20px;
  background: rgba(255, 255, 255, 0.95);
  border-bottom: 1px solid var(--line);
}
.legal-brand {
  font-weight: 700;
}
</style>
