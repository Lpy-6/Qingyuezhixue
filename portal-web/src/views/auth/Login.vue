<template>
  <main class="auth">
    <div class="card auth-card">
      <h2>登录</h2>
      <p class="tip">占位页 · 注册/登录/找回密码接口随 auth 模块接入</p>
      <el-button type="primary" :icon="HomeFilled" @click="$router.push('/')">返回首页</el-button>
    </div>
  </main>
</template>

<script setup lang="ts">
import { HomeFilled } from '@element-plus/icons-vue'
</script>

<style scoped>
.auth {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
}
.auth-card {
  background: var(--card);
  border-radius: var(--radius);
  padding: 36px 28px;
  text-align: center;
  box-shadow: 0 12px 40px rgba(30, 40, 90, 0.12);
}
.auth-card h2 {
  margin-bottom: 8px;
}
.tip {
  color: var(--muted);
  font-size: 13px;
  margin-bottom: 20px;
}
</style>
