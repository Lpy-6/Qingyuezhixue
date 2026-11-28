<template>
  <div class="login-wrap">
    <span class="blob blob-a" />
    <span class="blob blob-b" />
    <span class="blob blob-c" />
    <div class="login-card">
      <div class="brand-panel">
        <span class="deco deco-1" />
        <span class="deco deco-2" />
        <div class="brand">
          <span class="brand-logo">轻</span>
          <div>
            <p class="brand-name">轻悦智学</p>
            <p class="brand-sub">管理后台</p>
          </div>
        </div>
        <p class="slogan">轻装学习 · 悦见成长</p>
        <ul class="features">
          <li>内容维护 · 学科 / 课程 / 题库一站式管理</li>
          <li>审核流转 · 题目与面试题全流程把关</li>
          <li>学员观察 · 学习进度与面试报告尽收眼底</li>
        </ul>
        <p class="brand-note">仅限授权管理员使用，与学员端为两套独立账号体系</p>
      </div>
      <div class="form-panel">
        <h2 class="welcome">欢迎回来</h2>
        <p class="welcome-sub">请使用管理员账号登录后台</p>
        <el-form ref="formRef" :model="form" :rules="rules" size="large" @submit.prevent>
          <el-form-item prop="username">
            <el-input v-model="form.username" placeholder="用户名 / 手机号" :prefix-icon="User" autocomplete="username" />
          </el-form-item>
          <el-form-item prop="password">
            <el-input
              v-model="form.password"
              type="password"
              placeholder="登录密码"
              :prefix-icon="Lock"
              show-password
              autocomplete="current-password"
              @keyup.enter="onSubmit"
            />
          </el-form-item>
          <el-button type="primary" class="submit" :loading="loading" :icon="Right" native-type="submit" @click="onSubmit">
            {{ loading ? '登录中…' : '登录后台' }}
          </el-button>
        </el-form>
        <p class="login-hint">支持用户名或手机号登录</p>
        <div class="links">
          <a class="link" @click="onForgot">忘记密码？</a>
          <a class="link" :href="portalUrl">返回学员前台</a>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, FormInstance, FormRules } from 'element-plus'
import { Lock, Right, User } from '@element-plus/icons-vue'
import { loginAndPersist } from '@/api/auth'

const router = useRouter()

const formRef = ref<FormInstance>()
const loading = ref(false)
const form = reactive({ username: '', password: '' })
const portalUrl = import.meta.env.VITE_PORTAL_URL as string | undefined

const rules: FormRules = {
  username: [{ required: true, message: '请输入用户名或手机号', trigger: 'blur' }],
  password: [{ required: true, message: '请输入登录密码', trigger: 'blur' }],
}

/** 业务错误码 → 提示文案（04 §5.1） */
const errorTextMap: Record<number, string> = {
  30009: '管理员账号或密码错误',
  30010: '失败次数过多，账号已临时锁定，请 5 分钟后再试',
  30011: '该账号已被禁用，请联系超级管理员',
}

async function onSubmit(): Promise<void> {
  if (loading.value) return
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  loading.value = true
  try {
    await loginAndPersist(form.username.trim(), form.password)
    ElMessage.success('登录成功')
    router.push({ name: 'dashboard' })
  } catch (err) {
    const e = err as { code?: number; message?: string }
    if (e.code === undefined) {
      ElMessage.error('无法连接后端服务，请确认后端已启动')
    } else {
      ElMessage.error(errorTextMap[e.code ?? 0] ?? e.message ?? '登录失败，请稍后重试')
    }
  } finally {
    loading.value = false
  }
}

function onForgot(): void {
  ElMessage.info('请联系超级管理员重置密码（后台重置为随机短密码）')
}
</script>

<style scoped>
.login-wrap {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(165deg, #e8fbf4 0%, #d7f3ec 45%, #e3f6f1 100%);
  position: relative;
  overflow: hidden;
  padding: 24px;
}
/* 背景薄荷光斑，营造清新氛围 */
.blob {
  position: absolute;
  border-radius: 50%;
  filter: blur(70px);
  opacity: 0.5;
  pointer-events: none;
}
.blob-a {
  width: 420px;
  height: 420px;
  background: #99efd8;
  top: -120px;
  left: -100px;
}
.blob-b {
  width: 360px;
  height: 360px;
  background: #a8ecf5;
  bottom: -110px;
  right: -80px;
}
.blob-c {
  width: 220px;
  height: 220px;
  background: #c8f7e4;
  bottom: 40px;
  left: 30%;
}
.login-card {
  position: relative;
  z-index: 1;
  display: flex;
  width: 860px;
  max-width: 100%;
  min-height: 480px;
  background: #fff;
  border-radius: 20px;
  box-shadow: 0 24px 70px rgba(13, 84, 73, 0.18);
  overflow: hidden;
}

/* ===== 左侧品牌区 ===== */
.brand-panel {
  flex: 1;
  background: linear-gradient(160deg, #0c8f7f 0%, #14b8a6 55%, #2cc7b4 100%);
  color: #fff;
  padding: 44px 38px;
  display: flex;
  flex-direction: column;
  position: relative;
  overflow: hidden;
}
.deco {
  position: absolute;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.08);
}
.deco-1 {
  width: 260px;
  height: 260px;
  top: -80px;
  right: -70px;
}
.deco-2 {
  width: 180px;
  height: 180px;
  bottom: -60px;
  left: -50px;
}
.brand {
  display: flex;
  align-items: center;
  gap: 12px;
}
.brand-logo {
  width: 46px;
  height: 46px;
  border-radius: 13px;
  background: rgba(255, 255, 255, 0.18);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 21px;
  font-weight: 800;
}
.brand-name {
  font-size: 18px;
  font-weight: 800;
}
.brand-sub {
  font-size: 12px;
  opacity: 0.85;
}
.slogan {
  margin-top: 56px;
  font-size: 22px;
  font-weight: 700;
  letter-spacing: 2px;
}
.features {
  list-style: none;
  margin-top: 26px;
  display: grid;
  gap: 14px;
  font-size: 13.5px;
  opacity: 0.95;
}
.features li {
  display: flex;
  align-items: center;
  gap: 10px;
}
.features li::before {
  content: '';
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #a7f3d0;
  flex-shrink: 0;
}
.brand-note {
  margin-top: auto;
  font-size: 12px;
  line-height: 1.7;
  opacity: 0.75;
}

/* ===== 右侧表单区 ===== */
.form-panel {
  width: 380px;
  padding: 56px 44px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}
.welcome {
  font-size: 24px;
  font-weight: 800;
  color: var(--text);
}
.welcome-sub {
  color: var(--muted);
  font-size: 13.5px;
  margin: 8px 0 30px;
}
.submit {
  width: 100%;
  margin-top: 6px;
  height: 44px;
  font-size: 15px;
  background: linear-gradient(135deg, #14b8a6, #2cc7b4);
  border: none;
}
.submit:hover {
  background: linear-gradient(135deg, #0d9488, #22b8a4);
}
.links {
  display: flex;
  justify-content: space-between;
  margin-top: 18px;
}
.login-hint {
  color: var(--muted);
  font-size: 12px;
  margin-top: 14px;
  text-align: center;
}
.link {
  color: var(--muted);
  font-size: 13px;
  cursor: pointer;
}
.link:hover {
  color: var(--primary);
}

/* 窄屏隐藏品牌区 */
@media (max-width: 760px) {
  .brand-panel {
    display: none;
  }
  .form-panel {
    width: 100%;
  }
}
</style>
