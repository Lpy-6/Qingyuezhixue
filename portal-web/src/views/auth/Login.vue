<template>
  <AuthShell title="欢迎回来" subtitle="登录后继续你的学习旅程">
    <DevCodeBanner v-if="mode === 'sms' && sms.devCode.value" :code="sms.devCode.value" />
    <!-- 登录方式切换 -->
    <div class="mode-tabs" role="tablist">
      <button
        type="button"
        role="tab"
        class="mode-tab"
        :class="{ active: mode === 'password' }"
        :aria-selected="mode === 'password'"
        @click="switchMode('password')"
      >
        <el-icon :size="15"><Lock /></el-icon>密码登录
      </button>
      <button
        type="button"
        role="tab"
        class="mode-tab"
        :class="{ active: mode === 'sms' }"
        :aria-selected="mode === 'sms'"
        @click="switchMode('sms')"
      >
        <el-icon :size="15"><Iphone /></el-icon>验证码登录
      </button>
    </div>

    <!-- 密码登录 -->
    <el-form
      v-if="mode === 'password'"
      ref="pwdFormRef"
      :model="pwdForm"
      :rules="pwdRules"
      label-position="top"
      hide-required-asterisk
      @submit.prevent="submitPassword"
    >
      <el-form-item label="手机号 / 邮箱" prop="account">
        <el-input
          v-model.trim="pwdForm.account"
          placeholder="请输入注册手机号或绑定邮箱"
          autocomplete="username"
          size="large"
          :prefix-icon="User"
        />
      </el-form-item>
      <el-form-item label="密码" prop="password">
        <el-input
          v-model="pwdForm.password"
          type="password"
          placeholder="请输入登录密码"
          autocomplete="current-password"
          size="large"
          show-password
          :prefix-icon="Lock"
          @keyup.enter="submitPassword"
        />
      </el-form-item>
      <div class="options-row">
        <el-checkbox v-model="rememberMe">记住我</el-checkbox>
        <RouterLink class="text-link" :to="{ path: '/auth/forgot' }">忘记密码？</RouterLink>
      </div>
      <el-button class="submit" type="primary" :loading="submitting" @click="submitPassword">
        {{ submitting ? '登录中…' : '登 录' }}
      </el-button>
    </el-form>

    <!-- 验证码登录 -->
    <el-form
      v-else
      ref="smsFormRef"
      :model="smsForm"
      :rules="smsRules"
      label-position="top"
      hide-required-asterisk
      @submit.prevent="submitSms"
    >
      <el-form-item label="手机号" prop="mobile">
        <el-input
          v-model.trim="smsForm.mobile"
          placeholder="请输入手机号"
          maxlength="11"
          inputmode="numeric"
          autocomplete="tel"
          size="large"
          :prefix-icon="Iphone"
        />
      </el-form-item>
      <el-form-item label="验证码" prop="code">
        <div class="code-row">
          <el-input
            v-model.trim="smsForm.code"
            placeholder="6 位验证码"
            maxlength="6"
            inputmode="numeric"
            autocomplete="one-time-code"
            size="large"
            :prefix-icon="Message"
            @keyup.enter="submitSms"
          />
          <el-button
            class="send-btn"
            size="large"
            :disabled="sms.seconds.value > 0"
            :loading="sms.sending.value"
            @click="sms.send('login')"
          >
            {{ sms.seconds.value > 0 ? `${sms.seconds.value}s 后重发` : '获取验证码' }}
          </el-button>
        </div>
      </el-form-item>
      <div class="options-row">
        <el-checkbox v-model="rememberMe">记住我</el-checkbox>
        <span class="muted small">未注册手机号请先注册</span>
      </div>
      <el-button class="submit" type="primary" :loading="submitting" @click="submitSms">
        {{ submitting ? '登录中…' : '登 录' }}
      </el-button>
    </el-form>

    <template #footer>
      还没有账号？
      <RouterLink :to="{ path: '/auth/register', query: route.query }">立即注册</RouterLink>
    </template>
  </AuthShell>
</template>

<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { Iphone, Lock, Message, User } from '@element-plus/icons-vue'
import AuthShell from '@/components/auth/AuthShell.vue'
import DevCodeBanner from '@/components/auth/DevCodeBanner.vue'
import { loginPassword, loginSms } from '@/api/auth'
import { useSmsCode } from '@/composables/useSmsCode'
import { useUserStore } from '@/store/user'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const mode = ref<'password' | 'sms'>('password')
// 「记住我」默认勾选（需求 2.2：勾选后 refresh 14 天滚动，不勾 2 小时）
const rememberMe = ref(true)
const submitting = ref(false)

const pwdFormRef = ref<FormInstance>()
const pwdForm = reactive({ account: '', password: '' })
const pwdRules: FormRules = {
  account: [{ required: true, message: '请输入手机号或邮箱', trigger: 'blur' }],
  password: [{ required: true, message: '请输入登录密码', trigger: 'blur' }],
}

const smsFormRef = ref<FormInstance>()
const smsForm = reactive({ mobile: '', code: '' })
const smsRules: FormRules = {
  mobile: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '手机号格式不正确', trigger: 'blur' },
  ],
  code: [
    { required: true, message: '请输入验证码', trigger: 'blur' },
    { pattern: /^\d{6}$/, message: '验证码为 6 位数字', trigger: 'blur' },
  ],
}
const sms = useSmsCode(() => smsForm.mobile)

function switchMode(next: 'password' | 'sms'): void {
  mode.value = next
}

/** 仅允许站内相对路径回跳，防止开放重定向 */
function resolveRedirect(): string {
  const raw = route.query.redirect
  const target = typeof raw === 'string' ? raw : ''
  if (target.startsWith('/') && !target.startsWith('//') && !target.startsWith('/auth/')) {
    return target
  }
  return '/'
}

function loginErrorText(err: unknown, fallback: string): string {
  const e = err as { code?: number; message?: string; fieldErrors?: Record<string, string> }
  if (e?.fieldErrors) {
    const first = Object.values(e.fieldErrors)[0]
    if (first) return first
  }
  switch (e?.code) {
    case 20003:
      return '账号或密码错误，请检查后重试'
    case 20004:
      return '密码错误次数过多，账号已锁定 5 分钟'
    case 20005:
      return '账号已被禁用，请联系管理员'
    case 10005:
      return e.message || '操作过于频繁，请稍后再试'
    default:
      return e?.message || fallback
  }
}

async function submitPassword(): Promise<void> {
  if (submitting.value) return
  const valid = await pwdFormRef.value?.validate().catch(() => false)
  if (!valid) return
  submitting.value = true
  try {
    const result = await loginPassword({
      account: pwdForm.account,
      password: pwdForm.password,
      rememberMe: rememberMe.value,
    })
    userStore.applySession(result)
    ElMessage.success(`欢迎回来，${result.nickname || '同学'}`)
    await router.replace(resolveRedirect())
  } catch (err) {
    ElMessage.error(loginErrorText(err, '登录失败，请稍后重试'))
  } finally {
    submitting.value = false
  }
}

async function submitSms(): Promise<void> {
  if (submitting.value) return
  const valid = await smsFormRef.value?.validate().catch(() => false)
  if (!valid) return
  submitting.value = true
  try {
    const result = await loginSms({
      mobile: smsForm.mobile,
      code: smsForm.code,
      rememberMe: rememberMe.value,
    })
    userStore.applySession(result)
    ElMessage.success(`欢迎回来，${result.nickname || '同学'}`)
    await router.replace(resolveRedirect())
  } catch (err) {
    ElMessage.error(loginErrorText(err, '登录失败，请稍后重试'))
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
.mode-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4px;
  padding: 4px;
  margin: 22px 0 20px;
  border-radius: 13px;
  background: #edf7f4;
}
.mode-tab {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 38px;
  border: none;
  border-radius: 10px;
  background: transparent;
  color: var(--muted);
  font-size: 14px;
  font-weight: 600;
  transition: 0.16s;
}
.mode-tab:hover {
  color: var(--primary-deep);
}
.mode-tab.active {
  background: #fff;
  color: var(--primary-deep);
  box-shadow: 0 3px 10px rgba(20, 184, 166, 0.16);
}
.options-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: -4px 0 18px;
}
.options-row :deep(.el-checkbox__label) {
  font-size: 13.5px;
  color: #41524e;
}
.text-link {
  font-size: 13.5px;
  color: var(--primary-deep);
  font-weight: 600;
}
.text-link:hover {
  text-decoration: underline;
}
.code-row {
  display: flex;
  gap: 10px;
  width: 100%;
}
.code-row :deep(.el-input) {
  flex: 1;
  min-width: 0;
}
.send-btn {
  flex-shrink: 0;
  min-width: 114px;
  height: 42px;
  border-radius: 11px;
  border: 1px solid #bfe9e1;
  background: var(--primary-soft);
  color: var(--primary-deep);
  font-weight: 600;
  font-size: 13.5px;
}
.send-btn:hover:not(:disabled) {
  background: #d8f3ed;
  border-color: var(--primary);
  color: var(--primary-deep);
}
.send-btn:disabled {
  background: #f1f6f4;
  border-color: var(--line);
  color: #9aaba6;
}
</style>