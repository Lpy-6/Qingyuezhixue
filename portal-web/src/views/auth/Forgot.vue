<template>
  <AuthShell title="找回密码" :subtitle="stepSubtitle">
    <DevCodeBanner v-if="step === 0 && sms.devCode.value" :code="sms.devCode.value" />
    <!-- 步骤指示 -->
    <ol class="steps">
      <li v-for="s in 3" :key="s" :class="{ active: step === s - 1, done: step > s - 1 }">
        <span class="dot">
          <el-icon v-if="step > s - 1" :size="13"><Check /></el-icon>
          <template v-else>{{ s }}</template>
        </span>
        <span class="label">{{ stepLabels[s - 1] }}</span>
      </li>
    </ol>

    <!-- 第一步：验证手机号 -->
    <el-form
      v-if="step === 0"
      ref="verifyFormRef"
      :model="verifyForm"
      :rules="verifyRules"
      label-position="top"
      hide-required-asterisk
      @submit.prevent="submitVerify"
    >
      <el-form-item label="注册手机号" prop="mobile">
        <el-input
          v-model.trim="verifyForm.mobile"
          placeholder="请输入注册时使用的手机号"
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
            v-model.trim="verifyForm.code"
            placeholder="6 位验证码"
            maxlength="6"
            inputmode="numeric"
            autocomplete="one-time-code"
            size="large"
            :prefix-icon="Message"
            @keyup.enter="submitVerify"
          />
          <el-button
            class="send-btn"
            size="large"
            :disabled="sms.seconds.value > 0"
            :loading="sms.sending.value"
            @click="sms.send('reset')"
          >
            {{ sms.seconds.value > 0 ? `${sms.seconds.value}s 后重发` : '获取验证码' }}
          </el-button>
        </div>
      </el-form-item>
      <el-button class="submit" type="primary" :loading="loading" @click="submitVerify">
        {{ loading ? '验证中…' : '下一步' }}
      </el-button>
    </el-form>

    <!-- 第二步：设置新密码 -->
    <el-form
      v-else-if="step === 1"
      ref="resetFormRef"
      :model="resetForm"
      :rules="resetRules"
      label-position="top"
      hide-required-asterisk
      @submit.prevent="submitReset"
    >
      <el-form-item label="新密码" prop="newPassword">
        <el-input
          v-model="resetForm.newPassword"
          type="password"
          placeholder="6~20 位，建议字母与数字组合"
          maxlength="20"
          autocomplete="new-password"
          size="large"
          show-password
          :prefix-icon="Lock"
        />
      </el-form-item>
      <el-form-item label="确认新密码" prop="confirmPassword">
        <el-input
          v-model="resetForm.confirmPassword"
          type="password"
          placeholder="请再次输入新密码"
          maxlength="20"
          autocomplete="new-password"
          size="large"
          show-password
          :prefix-icon="Lock"
          @keyup.enter="submitReset"
        />
      </el-form-item>
      <p class="hint">重置成功后，该账号在所有设备上的登录状态都将失效，需要重新登录。</p>
      <el-button class="submit" type="primary" :loading="loading" @click="submitReset">
        {{ loading ? '提交中…' : '重置密码' }}
      </el-button>
    </el-form>

    <!-- 第三步：完成 -->
    <div v-else class="done">
      <span class="done-icon"><el-icon :size="34"><Check /></el-icon></span>
      <h3>密码重置成功</h3>
      <p>请使用新密码登录，旧登录状态已全部失效。</p>
      <el-button class="submit" type="primary" @click="router.replace('/auth/login')">去登录</el-button>
    </div>

    <template v-if="step !== 2" #footer>
      想起密码了？
      <RouterLink to="/auth/login">返回登录</RouterLink>
    </template>
  </AuthShell>
</template>

<script setup lang="ts">
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { Check, Iphone, Lock, Message } from '@element-plus/icons-vue'
import AuthShell from '@/components/auth/AuthShell.vue'
import DevCodeBanner from '@/components/auth/DevCodeBanner.vue'
import { resetPassword, resetVerify } from '@/api/auth'
import { useSmsCode } from '@/composables/useSmsCode'

const router = useRouter()
const stepLabels = ['验证手机', '重置密码', '完成']
const step = ref(0)
const loading = ref(false)
const resetToken = ref('')
/** 重置令牌 10 分钟有效，记录获取时间用于过期提醒（P-A05） */
const tokenExpireAt = ref(0)

const stepSubtitle = computed(() => {
  if (step.value === 0) return '第 1 步：验证你的注册手机号'
  if (step.value === 1) return '第 2 步：设置一个新的登录密码'
  return '全部完成啦'
})

// 第一步
const verifyFormRef = ref<FormInstance>()
const verifyForm = reactive({ mobile: '', code: '' })
const verifyRules: FormRules = {
  mobile: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '手机号格式不正确', trigger: 'blur' },
  ],
  code: [
    { required: true, message: '请输入验证码', trigger: 'blur' },
    { pattern: /^\d{6}$/, message: '验证码为 6 位数字', trigger: 'blur' },
  ],
}
const sms = useSmsCode(() => verifyForm.mobile)

// 第二步
const resetFormRef = ref<FormInstance>()
const resetForm = reactive({ newPassword: '', confirmPassword: '' })
const resetRules: FormRules = {
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, max: 20, message: '密码长度为 6~20 位', trigger: 'blur' },
  ],
  confirmPassword: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    {
      validator: (_rule, value, callback) => {
        if (value !== resetForm.newPassword) callback(new Error('两次输入的密码不一致'))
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
  if (e?.code === 10003) return e.message || '该手机号尚未注册'
  return e?.message || fallback
}

async function submitVerify(): Promise<void> {
  if (loading.value) return
  const valid = await verifyFormRef.value?.validate().catch(() => false)
  if (!valid) return
  loading.value = true
  try {
    const result = await resetVerify({ mobile: verifyForm.mobile, code: verifyForm.code })
    resetToken.value = result.resetToken
    tokenExpireAt.value = Date.now() + 10 * 60 * 1000
    step.value = 1
  } catch (err) {
    ElMessage.error(errorText(err, '验证失败，请稍后重试'))
  } finally {
    loading.value = false
  }
}

async function submitReset(): Promise<void> {
  if (loading.value) return
  const valid = await resetFormRef.value?.validate().catch(() => false)
  if (!valid) return
  if (Date.now() > tokenExpireAt.value) {
    ElMessage.warning('验证已超过 10 分钟，请重新验证手机号')
    step.value = 0
    verifyForm.code = ''
    return
  }
  loading.value = true
  try {
    await resetPassword({ resetToken: resetToken.value, newPassword: resetForm.newPassword })
    step.value = 2
  } catch (err) {
    const e = err as { code?: number; message?: string }
    ElMessage.error(errorText(err, '重置失败，请稍后重试'))
    // 重置令牌失效（过期/已使用）时回到第一步重新验证
    if (e?.code === 10003) {
      step.value = 0
      verifyForm.code = ''
    }
  } finally {
    loading.value = false
  }
}
</script>

<style scoped>
.steps {
  list-style: none;
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 22px 0 22px;
}
.steps li {
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  position: relative;
  color: #9aaba6;
  font-size: 12px;
}
.steps li:not(:last-child)::after {
  content: '';
  position: absolute;
  top: 12px;
  left: calc(50% + 18px);
  right: calc(-50% + 18px);
  height: 2px;
  border-radius: 2px;
  background: #e3efe9;
}
.steps li.done:not(:last-child)::after {
  background: var(--primary);
}
.steps .dot {
  width: 26px;
  height: 26px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 12.5px;
  font-weight: 700;
  background: #eef6f4;
  color: #8aa19c;
  border: 1.5px solid #d9ebe6;
  position: relative;
  z-index: 1;
  transition: 0.2s;
}
.steps li.active {
  color: var(--primary-deep);
  font-weight: 700;
}
.steps li.active .dot {
  background: linear-gradient(135deg, #14b8a6, #2dd4bf);
  border-color: transparent;
  color: #fff;
  box-shadow: 0 4px 10px rgba(20, 184, 166, 0.3);
}
.steps li.done {
  color: var(--primary-deep);
}
.steps li.done .dot {
  background: var(--primary-soft);
  border-color: var(--primary);
  color: var(--primary-deep);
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
.hint {
  font-size: 12.5px;
  color: var(--muted);
  line-height: 1.6;
  margin: -2px 0 18px;
  padding: 9px 12px;
  border-radius: 10px;
  background: #f4faf8;
}
.done {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 20px 0 6px;
}
.done-icon {
  width: 68px;
  height: 68px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  background: linear-gradient(135deg, #14b8a6, #2dd4bf);
  box-shadow: 0 12px 26px rgba(20, 184, 166, 0.3);
  margin-bottom: 16px;
}
.done h3 {
  font-size: 18px;
  font-weight: 800;
  color: var(--text);
}
.done p {
  margin: 8px 0 22px;
  font-size: 13.5px;
  color: var(--muted);
}
</style>