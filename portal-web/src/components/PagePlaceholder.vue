<template>
  <div class="placeholder-page">
    <div class="placeholder-card">
      <div class="placeholder-icon">
        <el-icon :size="26"><Clock /></el-icon>
      </div>
      <h1 class="placeholder-title">{{ title }}</h1>
      <p v-if="description" class="placeholder-desc">{{ description }}</p>
      <p class="placeholder-tip">页面开发中，对应功能模块接入后开放</p>
      <button class="btn tiny" type="button" @click="goBack">返回上一页</button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Clock } from '@element-plus/icons-vue'

/** 未开发页面的统一空占位：后续各模块开发时用真实页面替换 */
defineProps<{
  title: string
  description?: string
}>()

function goBack(): void {
  if (window.history.length > 1) {
    window.history.back()
  } else {
    window.location.href = '/'
  }
}
</script>

<style scoped>
.placeholder-page {
  min-height: 60vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px 16px;
}
.placeholder-card {
  width: 100%;
  max-width: 460px;
  background: var(--card);
  border-radius: 18px;
  padding: 44px 28px;
  text-align: center;
  box-shadow: 0 12px 40px rgba(30, 40, 90, 0.1);
}
.placeholder-icon {
  width: 56px;
  height: 56px;
  margin: 0 auto 16px;
  border-radius: 16px;
  background: var(--primary-soft);
  color: var(--primary);
  display: flex;
  align-items: center;
  justify-content: center;
}
.placeholder-title {
  font-size: 18px;
  margin-bottom: 8px;
}
.placeholder-desc {
  color: var(--muted);
  font-size: 13.5px;
  margin-bottom: 4px;
}
.placeholder-tip {
  color: var(--muted);
  font-size: 12.5px;
  margin-bottom: 18px;
}
</style>
