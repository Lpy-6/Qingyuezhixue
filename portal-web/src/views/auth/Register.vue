<template>
  <AuthShell title="创建账号" subtitle="花一分钟注册，开启轻悦学习之旅">
    <DevCodeBanner v-if="sms.devCode.value" :code="sms.devCode.value" />
    <el-form
      ref="formRef"
      :model="form"
      :rules="rules"
      label-position="top"
      hide-required-asterisk
      @submit.prevent="submit"
    >
      <el-form-item label="手机号" prop="mobile">
        <el-input
          v-model.trim="form.mobile"
          placeholder="请输入 11 位手机号"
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
            v-model.trim="form.code"
            placeholder="6 位验证码"
            maxlength="6"
            inputmode="numeric"
            autocomplete="one-time-code"
            size="large"
            :prefix-icon="Message"
          />
          <el-button
            class="send-btn"
            size="large"
            :disabled="sms.seconds.value > 0"
            :loading="sms.sending.value"
            @click="sms.send('register')"
          >
            {{ sms.seconds.value > 0 ? `${sms.seconds.value}s 后重发` : '获取验证码' }}
          </el-button>
        </div>
      </el-form-item>

      <el-form-item label="设置密码" prop="password">
        <el-input
          v-model="form.password"
          type="password"
          placeholder="6~20 位，建议字母与数字组合"
          maxlength="20"
          autocomplete="new-password"
          size="large"
          show-password
          :prefix-icon="Lock"
        />
        <!-- 密码强度提示 -->
        <div v-if="form.password" class="strength">
          <div class="strength-bars">
            <span v-for="i in 3" :key="i" class="bar" :class="i <= strength.score ? strength.level : ''"></span>
          </div>
          <span class="strength-label" :class="strength.level">{{ strength.label }}</span>
        </div>
      </el-form-item>

      <el-form-item label="确认密码" prop="confirmPassword">
        <el-input
          v-model="form.confirmPassword"
          type="password"
          placeholder="请再次输入密码"
          maxlength="20"
          autocomplete="new-password"
          size="large"
          show-password
          :prefix-icon="Lock"
          @keyup.enter="submit"
        />
      </el-form-item>

      <div class="agree-wrap">
        <el-checkbox v-model="form.agreedProtocol">我已阅读并同意</el-checkbox>
        <span class="agree-links">
          <a href="/legal/user" target="_blank" rel="noopener">《用户协议》</a>和
          <a href="/legal/privacy" target="_blank" rel="noopener">《隐私政策》</a>
        </span>
      </div>
      <p v-if="agreeError" class="agree-error">{{ agreeError }}</p>

      <el-button class="submit" type="primary" :loading="submitting" @click="submit">
        {{ submitting ? '注册中…' : '注 册' }}
      </el-button>
    </el-form>

    <template #footer>
      已有账号？
      <RouterLink :to="{ path: '/auth/login', query: route.query }">去登录</RouterLink>
    </template>
  </AuthShell>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { Iphone, Lock, Message } from '@element-plus/icons-vue'
import AuthShell from '@/components/auth/AuthShell.vue'
import DevCodeBanner from '@/components/auth/DevCodeBanner.vue'
import { register } from '@/api/auth'
import { useSmsCode } from '@/composables/useSmsCode'
import { useUserStore } from '@/store/user'

const route = useRoute()
const router = useRouter()
const userStore = useUserStore()

const formRef = ref<FormInstance>()
const submitting = ref(false)
const agreeError = ref('')

const form = reactive({
  mobile: '',
  code: '',
  password: '',
  confirmPassword: '',
  agreedProtocol: false,
})

const sms = useSmsCode(() => form.mobile)

/** 密码强度：长度 ≥8、字母+数字、含特殊字符或 ≥12 位，命中越多越强 */
const strength = computed(() => {
  const pwd = form.password
  let score = 0
  if (pwd.length >= 8) score += 1
  if (/[A-Za-z]/.test(pwd) && /\d/.test(pwd)) score += 1
  if (/[^A-Za-z0-9]/.test(pwd) || pwd.length >= 12) score += 1
  if (pwd.length < 6) score = 0
  if (score <= 1) return { score: 1, level: 'weak', label: '强度较弱' }
  if (score === 2) return { score: 2, level: 'mid', label: '强度中等' }
  return { score: 3, level: 'strong', label: '强度较高' }
})

const rules: FormRules = {
  mobile: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '手机号格式不正确', trigger: 'blur' },
  ],
  code: [
    { required: true, message: '请输入验证码', trigger: 'blur' },
    { pattern: /^\d{6}$/, message: '验证码为 6 位数字', trigger: 'blur' },
  ],
  password: [
    { required: true, message: '请设置密码', trigger: 'blur' },
    { min: 6, max: 20, message: '密码长度为 6~20 位', trigger: 'blur' },
  ],
  confirmPassword: [
    { required: true, message: '请再次输入密码', trigger: 'blur' },
    {
      validator: (_rule, value, callback) => {
        if (value !== form.password) callback(new Error('两次输入的密码不一致'))
        else callback()
      },
      trigger: 'blur',
    },
  ],
}

function errorText(err: unknown, fallback: string): string {
  const e = err as { code?: number; message?: string; fieldErrors?: Record<string, string> }
  if (e?.fieldErrors) {
    const first = Object.values(e.fieldErrors)[0]
    if (first) return first
  }
  if (e?.code === 20002) return e.message || '验证码错误或已失效'
  if (e?.code === 20001) return e.message || '该手机号已注册，请直接登录'
  return e?.message || fallback
}

async function submit(): Promise<void> {
  if (submitting.value) return
  agreeError.value = ''
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  if (!form.agreedProtocol) {
    agreeError.value = '请先阅读并勾选同意《用户协议》和《隐私政策》'
    return
  }
  submitting.value = true
  try {
    const result = await register({
      mobile: form.mobile,
      code: form.code,
      password: form.password,
      agreedProtocol: true,
    })
    userStore.applySession(result)
    ElMessage.success('注册成功，已自动登录')
    await router.replace('/profile')
  } catch (err) {
    ElMessage.error(errorText(err, '注册失败，请稍后重试'))
  } finally {
    submitting.value = false
  }
}
</script>

<style scoped>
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
.strength {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  margin-top: 7px;
}
.strength-bars {
  flex: 1;
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 5px;
}
.strength-bars .bar {
  height: 4px;
  border-radius: 999px;
  background: #e6efec;
  transition: 0.2s;
}
.strength-bars .bar.weak {
  background: #f59e0b;
}
.strength-bars .bar.mid {
  background: #14b8a6;
}
.strength-bars .bar.strong {
  background: #0d9488;
}
.strength-label {
  font-size: 12px;
  flex-shrink: 0;
}
.strength-label.weak {
  color: #b45309;
}
.strength-label.mid {
  color: #0d9488;
}
.strength-label.strong {
  color: #0f766e;
  font-weight: 600;
}
.agree-wrap {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0 2px;
  margin: -2px 0 4px;
  font-size: 13px;
  color: var(--muted);
}
.agree-wrap :deep(.el-checkbox__label) {
  font-size: 13px;
  color: var(--muted);
  padding-right: 0;
}
.agree-links {
  line-height: 1.6;
}
.agree-links a {
  color: var(--primary-deep);
  font-weight: 600;
}
.agree-links a:hover {
  text-decoration: underline;
}
.agree-error {
  font-size: 12px;
  color: var(--el-color-danger);
  margin: -2px 0 8px;
}
.submit {
  margin-top: 14px;
}
</style>