<template>
  <div class="placeholder-page">
    <div class="placeholder-card">
      <span class="ph-blob b1" aria-hidden="true"></span>
      <span class="ph-blob b2" aria-hidden="true"></span>
      <div class="placeholder-icon">
        <el-icon :size="30"><Clock /></el-icon>
      </div>
      <h1 class="placeholder-title">{{ title }}</h1>
      <p v-if="description" class="placeholder-desc">{{ description }}</p>
      <p class="placeholder-tip">页面开发中，对应功能模块接入后开放</p>
      <button class="btn primary" type="button" @click="goBack">返回上一页</button>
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
  min-height: 62vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px 16px;
}
.placeholder-card {
  position: relative;
  overflow: hidden;
  width: 100%;
  max-width: 480px;
  background: var(--card);
  border-radius: 28px;
  border: 1px solid rgba(226, 240, 235, 0.9);
  padding: 50px 32px 44px;
  text-align: center;
  box-shadow: var(--shadow-float);
}
.ph-blob {
  position: absolute;
  border-radius: 50%;
  pointer-events: none;
}
.ph-blob.b1 {
  width: 200px;
  height: 200px;
  right: -80px;
  top: -90px;
  background: radial-gradient(circle at 40% 40%, rgba(45, 212, 191, 0.22), transparent 70%);
}
.ph-blob.b2 {
  width: 180px;
  height: 180px;
  left: -80px;
  bottom: -90px;
  background: radial-gradient(circle at 40% 40%, rgba(34, 211, 238, 0.18), transparent 70%);
}
.placeholder-icon {
  position: relative;
  width: 72px;
  height: 72px;
  margin: 0 auto 20px;
  border-radius: 22px;
  background: linear-gradient(135deg, #14b8a6, #2dd4bf 60%, #22d3ee);
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 16px 30px rgba(20, 184, 166, 0.3);
}
.placeholder-title {
  position: relative;
  font-size: 22px;
  font-weight: 800;
  letter-spacing: 0.3px;
  margin-bottom: 8px;
}
.placeholder-desc {
  position: relative;
  color: var(--muted);
  font-size: 14px;
  margin-bottom: 4px;
}
.placeholder-tip {
  position: relative;
  color: var(--muted);
  font-size: 12.5px;
  margin-bottom: 22px;
}
.placeholder-card .btn {
  position: relative;
  padding: 10px 26px;
}
</style>