<template>
  <main class="home">
    <section class="hero card">
      <h1>轻悦智学</h1>
      <p>刷题 · 路线 · AI 模拟面试，一站式技术学习平台</p>
      <el-button type="primary" size="large" :icon="EditPen">开始刷题</el-button>
    </section>
    <p class="tip">基础工程占位页 · 各业务模块页面随开发逐步接入</p>
  </main>
</template>

<script setup lang="ts">
import { EditPen } from '@element-plus/icons-vue'
</script>

<style scoped>
.home {
  max-width: 720px;
  margin: 0 auto;
  padding: 24px 16px calc(var(--tabbar-h) + 24px);
}
.hero {
  background: var(--card);
  border-radius: var(--radius);
  padding: 40px 24px;
  text-align: center;
  box-shadow: 0 8px 30px rgba(90, 90, 180, 0.08);
}
.hero h1 {
  font-size: 26px;
  margin-bottom: 8px;
}
.hero p {
  color: var(--muted);
  margin-bottom: 20px;
}
.tip {
  text-align: center;
  color: var(--muted);
  font-size: 13px;
  margin-top: 24px;
}
</style>
