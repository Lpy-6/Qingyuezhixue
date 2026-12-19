<template>
  <div class="profile-page">
    <div v-if="loading && !profile" class="card state-card">
      <InlineState state="loading" text="正在加载个人信息…" />
    </div>
    <div v-else-if="loadError && !profile" class="card state-card">
      <InlineState state="error" text="个人信息加载失败" @retry="loadProfile" />
    </div>

    <template v-else-if="profile">
      <!-- 个人名片 -->
      <section class="hero-card">
        <span class="hero-blob a" aria-hidden="true"></span>
        <span class="hero-blob b" aria-hidden="true"></span>

        <div class="hero-main">
          <div
            class="avatar-wrap"
            :class="{ uploading }"
            role="button"
            tabindex="0"
            title="点击更换头像"
            @click="pickAvatar"
            @keyup.enter="pickAvatar"
          >
            <img v-if="avatarSrc" :src="avatarSrc" class="avatar" alt="头像" />
            <span v-else class="avatar avatar-fallback">{{ avatarInitial }}</span>
            <span class="avatar-mask">
              <el-icon :size="18"><Camera /></el-icon>
              <span>{{ uploading ? '上传中' : '换头像' }}</span>
            </span>
          </div>
          <input
            ref="fileInputRef"
            type="file"
            accept="image/jpeg,image/png"
            class="hidden-input"
            @change="onAvatarChange"
          />

          <div class="hero-info">
            <div class="name-row">
              <h1>{{ profile.nickname }}</h1>
              <span class="chip light">{{ genderText }}</span>
              <span v-if="profile.guideFinished" class="chip light">已开启学习</span>
            </div>
            <div class="meta-row">
              <span><el-icon :size="14"><Iphone /></el-icon>{{ profile.mobile }}</span>
              <span v-if="profile.email"><el-icon :size="14"><Message /></el-icon>{{ profile.email }}</span>
              <span v-if="profile.preferredSubjectName">
                <el-icon :size="14"><Compass /></el-icon>{{ profile.preferredSubjectName }}
              </span>
              <span v-else class="muted-light">尚未选择技术方向</span>
            </div>
          </div>
        </div>

        <div class="hero-actions">
          <button class="hero-btn solid" type="button" @click="openEdit">
            <el-icon :size="15"><EditPen /></el-icon>编辑资料
          </button>
          <button class="hero-btn ghost" type="button" @click="mobileDialog = true">
            <el-icon :size="15"><Iphone /></el-icon>改绑手机号
          </button>
        </div>
      </section>

      <!-- 学习统计 -->
      <section class="stats-grid">
        <div class="stat-card">
          <span class="stat-icon mint"><el-icon :size="19"><EditPen /></el-icon></span>
          <div>
            <div class="stat-num"><AnimatedNumber :value="profile.stats.practiceCount" /></div>
            <div class="stat-label">累计练习（题）</div>
          </div>
        </div>
        <div class="stat-card">
          <span class="stat-icon sky"><el-icon :size="19"><ChatDotRound /></el-icon></span>
          <div>
            <div class="stat-num"><AnimatedNumber :value="profile.stats.interviewCount" /></div>
            <div class="stat-label">AI 面试（场）</div>
          </div>
        </div>
        <div class="stat-card">
          <span class="stat-icon amber"><el-icon :size="19"><Collection /></el-icon></span>
          <div>
            <div class="stat-num"><AnimatedNumber :value="profile.stats.wrongQuestionCount" /></div>
            <div class="stat-label">待复习错题（道）</div>
          </div>
        </div>
        <div class="stat-card">
          <span class="stat-icon mint"><el-icon :size="19"><Calendar /></el-icon></span>
          <div>
            <div class="stat-num"><AnimatedNumber :value="profile.stats.totalPracticeDays" /></div>
            <div class="stat-label">累计练习天数（天）</div>
          </div>
        </div>
        <div class="stat-card">
          <span class="stat-icon sky"><el-icon :size="19"><TrendCharts /></el-icon></span>
          <div>
            <div class="stat-num">
              <AnimatedNumber :value="profile.stats.accuracyRate" suffix="%" />
            </div>
            <div class="stat-label">练习正确率</div>
          </div>
        </div>
        <div class="stat-card">
          <span class="stat-icon coral"><el-icon :size="19"><Sunny /></el-icon></span>
          <div>
            <div class="stat-num"><AnimatedNumber :value="profile.stats.consecutiveDays" /></div>
            <div class="stat-label">连续学习（天）</div>
          </div>
        </div>
      </section>

      <div class="content-grid">
        <!-- 账号资料 -->
        <section class="card info-card">
          <h2 class="card-title">账号资料</h2>
          <dl class="info-list">
            <div class="info-row">
              <dt>昵称</dt>
              <dd>{{ profile.nickname }}</dd>
            </div>
            <div class="info-row">
              <dt>手机号</dt>
              <dd>
                {{ profile.mobile }}
                <button class="link-btn" type="button" @click="mobileDialog = true">改绑</button>
              </dd>
            </div>
            <div class="info-row">
              <dt>邮箱</dt>
              <dd>{{ profile.email || '未绑定' }}</dd>
            </div>
            <div class="info-row">
              <dt>性别</dt>
              <dd>{{ genderText }}</dd>
            </div>
            <div class="info-row">
              <dt>技术方向</dt>
              <dd>{{ profile.preferredSubjectName || '未选择' }}</dd>
            </div>
          </dl>
          <div class="info-actions">
            <button class="btn" type="button" @click="openEdit">
              <el-icon :size="15"><EditPen /></el-icon>编辑资料
            </button>
            <button class="btn" type="button" @click="openPassword">
              <el-icon :size="15"><Lock /></el-icon>修改密码
            </button>
            <button class="btn" type="button" @click="jump('/profile/study')">
              <el-icon :size="15"><Tickets /></el-icon>学习记录
            </button>
          </div>
        </section>

        <!-- 账号安全与快捷入口 -->
        <section class="side-col">
          <div class="card secure-card">
            <h2 class="card-title">账号安全</h2>
            <ul class="secure-list">
              <li>
                <span class="secure-icon"><el-icon :size="17"><Lock /></el-icon></span>
                <div class="secure-text">
                  <b>登录密码</b>
                  <span>建议定期更换，保障账号安全</span>
                </div>
                <button class="btn tiny" type="button" @click="openPassword">修改</button>
              </li>
              <li>
                <span class="secure-icon"><el-icon :size="17"><Iphone /></el-icon></span>
                <div class="secure-text">
                  <b>绑定手机号</b>
                  <span>{{ profile.mobile }}</span>
                </div>
                <button class="btn tiny" type="button" @click="mobileDialog = true">改绑</button>
              </li>
              <li v-for="item in profile.oauthBindings" :key="item.id">
                <span class="secure-icon"><el-icon :size="17"><Link /></el-icon></span>
                <div class="secure-text">
                  <b>{{ providerLabel(item.provider) }}</b>
                  <span>绑定于 {{ item.boundAt || '—' }}</span>
                </div>
                <button class="btn tiny danger" type="button" @click="unbind(item)">解绑</button>
              </li>
            </ul>
            <p v-if="!profile.oauthBindings.length" class="oauth-tip">暂未绑定第三方账号（微信 / QQ / GitHub）</p>
          </div>

          <div class="card quick-card">
            <h2 class="card-title">我的学习</h2>
            <div class="quick-grid">
              <button class="quick-item" type="button" @click="jump('/profile/study')">
                <el-icon :size="19"><Tickets /></el-icon>
                <span>学习记录</span>
              </button>
              <button class="quick-item" type="button" @click="jump('/interview/records')">
                <el-icon :size="19"><ChatDotRound /></el-icon>
                <span>面试记录</span>
              </button>
              <button class="quick-item" type="button" @click="jump('/wrong-book')">
                <el-icon :size="19"><Collection /></el-icon>
                <span>错题本</span>
              </button>
              <button class="quick-item" type="button" @click="jump('/questions')">
                <el-icon :size="19"><EditPen /></el-icon>
                <span>去刷题</span>
              </button>
            </div>
          </div>
        </section>
      </div>

      <div class="logout-row">
        <button class="btn logout-btn" type="button" @click="confirmLogout">
          <el-icon :size="15"><SwitchButton /></el-icon>退出登录
        </button>
      </div>
    </template>

    <!-- ===== 编辑资料 ===== -->
    <el-dialog v-model="editDialog" title="编辑资料" width="460px" :close-on-click-modal="false" append-to-body>
      <el-form
        ref="editFormRef"
        :model="editForm"
        :rules="editRules"
        label-position="top"
        hide-required-asterisk
      >
        <el-form-item label="昵称" prop="nickname">
          <el-input v-model="editForm.nickname" maxlength="50" show-word-limit placeholder="1~50 个字符" />
        </el-form-item>
        <el-form-item label="邮箱（选填）" prop="email">
          <el-input v-model.trim="editForm.email" maxlength="100" placeholder="用于接收通知，也可作为登录账号" />
        </el-form-item>
        <el-form-item label="性别">
          <el-radio-group v-model="editForm.gender">
            <el-radio :value="0">保密</el-radio>
            <el-radio :value="1">男</el-radio>
            <el-radio :value="2">女</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="技术方向">
          <el-select
            v-model="editForm.preferredSubjectId"
            placeholder="选择感兴趣的方向（选填）"
            clearable
            class="full"
            :loading="subjectsLoading"
          >
            <el-option v-for="s in subjects" :key="s.id" :label="s.name" :value="s.id" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editDialog = false">取消</el-button>
        <el-button type="primary" :loading="savingEdit" @click="saveEdit">保存</el-button>
      </template>
    </el-dialog>

    <!-- ===== 修改密码 ===== -->
    <el-dialog v-model="pwdDialog" title="修改密码" width="440px" :close-on-click-modal="false" append-to-body>
      <el-form
        ref="pwdFormRef"
        :model="pwdForm"
        :rules="pwdRules"
        label-position="top"
        hide-required-asterisk
      >
        <el-form-item label="原密码" prop="oldPassword">
          <el-input v-model="pwdForm.oldPassword" type="password" show-password placeholder="请输入当前登录密码" autocomplete="current-password" />
        </el-form-item>
        <el-form-item label="新密码" prop="newPassword">
          <el-input v-model="pwdForm.newPassword" type="password" show-password maxlength="20" placeholder="6~20 位" autocomplete="new-password" />
        </el-form-item>
        <el-form-item label="确认新密码" prop="confirmPassword">
          <el-input v-model="pwdForm.confirmPassword" type="password" show-password maxlength="20" placeholder="请再次输入新密码" autocomplete="new-password" />
        </el-form-item>
        <p class="dialog-tip">修改成功后，所有设备上的登录状态都会失效，需要重新登录。</p>
      </el-form>
      <template #footer>
        <el-button @click="pwdDialog = false">取消</el-button>
        <el-button type="primary" :loading="savingPwd" @click="savePassword">确认修改</el-button>
      </template>
    </el-dialog>

    <!-- ===== 改绑手机号 ===== -->
    <el-dialog v-model="mobileDialog" title="改绑手机号" width="460px" :close-on-click-modal="false" append-to-body @open="onMobileOpen">
      <DevCodeBanner v-if="smsOld.devCode.value" :code="smsOld.devCode.value" />
      <DevCodeBanner v-if="smsNew.devCode.value" :code="smsNew.devCode.value" />
      <el-form
        ref="mobileFormRef"
        :model="mobileForm"
        :rules="mobileRules"
        label-position="top"
        hide-required-asterisk
      >
        <el-form-item label="当前手机号">
          <el-input :model-value="profile?.mobile" disabled />
        </el-form-item>
        <el-form-item label="原手机号验证码" prop="oldMobileCode">
          <div class="code-row">
            <el-input v-model.trim="mobileForm.oldMobileCode" maxlength="6" inputmode="numeric" placeholder="6 位验证码" :prefix-icon="Message" />
            <el-button
              class="send-btn"
              :disabled="smsOld.seconds.value > 0"
              :loading="smsOld.sending.value"
              @click="smsOld.send('rebind_old')"
            >
              {{ smsOld.seconds.value > 0 ? `${smsOld.seconds.value}s` : '获取验证码' }}
            </el-button>
          </div>
        </el-form-item>
        <el-form-item label="新手机号" prop="newMobile">
          <el-input v-model.trim="mobileForm.newMobile" maxlength="11" inputmode="numeric" placeholder="请输入新手机号" :prefix-icon="Iphone" />
        </el-form-item>
        <el-form-item label="新手机号验证码" prop="newMobileCode">
          <div class="code-row">
            <el-input v-model.trim="mobileForm.newMobileCode" maxlength="6" inputmode="numeric" placeholder="6 位验证码" :prefix-icon="Message" />
            <el-button
              class="send-btn"
              :disabled="smsNew.seconds.value > 0"
              :loading="smsNew.sending.value"
              @click="smsNew.send('rebind_new')"
            >
              {{ smsNew.seconds.value > 0 ? `${smsNew.seconds.value}s` : '获取验证码' }}
            </el-button>
          </div>
        </el-form-item>
        <p class="dialog-tip">改绑成功后，需要使用新手机号重新登录。</p>
      </el-form>
      <template #footer>
        <el-button @click="mobileDialog = false">取消</el-button>
        <el-button type="primary" :loading="savingMobile" @click="saveMobile">确认改绑</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import {
  Calendar,
  Camera,
  ChatDotRound,
  Collection,
  Compass,
  EditPen,
  Iphone,
  Link,
  Lock,
  Message,
  SwitchButton,
  Sunny,
  Tickets,
  TrendCharts,
} from '@element-plus/icons-vue'
import InlineState from '@/components/InlineState.vue'
import DevCodeBanner from '@/components/auth/DevCodeBanner.vue'
import AnimatedNumber from '@/components/AnimatedNumber.vue'
import {
  changePassword,
  getProfile,
  getSubjects,
  rebindMobile,
  unbindOauth,
  updateProfile,
  uploadAvatar,
} from '@/api/profile'
import { useSmsCode } from '@/composables/useSmsCode'
import { useSiteStore } from '@/store/site'
import { useUserStore } from '@/store/user'
import type { OauthBindingItem, ProfileView, SubjectBrief } from '@/types/user'

const router = useRouter()
const userStore = useUserStore()
const siteStore = useSiteStore()

const loading = ref(true)
const loadError = ref(false)
const profile = ref<ProfileView | null>(null)

/** 头像优先级：用户头像 → 管理端默认头像（系统设置）→ 昵称首字 */
const avatarSrc = computed(() => profile.value?.avatar || siteStore.defaultAvatar || '')
const avatarInitial = computed(() => (profile.value?.nickname || '学').slice(0, 1))
const genderText = computed(() => {
  const g = profile.value?.gender
  return g === 1 ? '男' : g === 2 ? '女' : '保密'
})

function providerLabel(provider: string): string {
  const map: Record<string, string> = { wechat: '微信', qq: 'QQ', github: 'GitHub' }
  return map[provider] ?? provider
}

function errText(err: unknown, fallback: string): string {
  const e = err as { code?: number; message?: string; fieldErrors?: Record<string, string> }
  if (e?.fieldErrors) {
    const first = Object.values(e.fieldErrors)[0]
    if (first) return first
  }
  if (e?.code === 20001) return e.message || '该邮箱或手机号已被其他账号使用'
  if (e?.code === 20002) return e.message || '验证码错误或已失效'
  if (e?.code === 20003) return e.message || '原密码不正确'
  if (e?.code === 10003) return e.message || '内容不存在或已失效'
  if (e?.code === 10008) return e.message || '图片不符合要求（JPG/PNG，≤2MB）'
  return e?.message || fallback
}

async function loadProfile(): Promise<void> {
  loading.value = true
  loadError.value = false
  try {
    profile.value = await getProfile()
    userStore.nickname = profile.value.nickname
    userStore.avatar = profile.value.avatar || ''
  } catch {
    loadError.value = true
  } finally {
    loading.value = false
  }
}

// ===== 头像上传（P-M08 + P-M02） =====
const fileInputRef = ref<HTMLInputElement>()
const uploading = ref(false)

function pickAvatar(): void {
  if (uploading.value) return
  fileInputRef.value?.click()
}

async function onAvatarChange(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file || !profile.value) return
  if (!['image/jpeg', 'image/png'].includes(file.type)) {
    ElMessage.warning('仅支持 JPG / PNG 格式的图片')
    return
  }
  if (file.size > 2 * 1024 * 1024) {
    ElMessage.warning('头像图片不能超过 2MB')
    return
  }
  uploading.value = true
  try {
    const { url } = await uploadAvatar(file)
    const p = profile.value
    profile.value = await updateProfile({
      nickname: p.nickname,
      email: p.email,
      gender: p.gender,
      avatar: url,
      preferredSubjectId: p.preferredSubjectId,
    })
    userStore.avatar = url
    ElMessage.success('头像已更新')
  } catch (err) {
    ElMessage.error(errText(err, '头像上传失败，请稍后重试'))
  } finally {
    uploading.value = false
  }
}

// ===== 编辑资料（P-M02） =====
const editDialog = ref(false)
const savingEdit = ref(false)
const editFormRef = ref<FormInstance>()
const editForm = reactive<{
  nickname: string
  email: string
  gender: number
  preferredSubjectId: number | undefined
}>({ nickname: '', email: '', gender: 0, preferredSubjectId: undefined })
const editRules: FormRules = {
  nickname: [
    { required: true, message: '昵称不能为空', trigger: 'blur' },
    { max: 50, message: '昵称不能超过 50 个字符', trigger: 'blur' },
    { validator: (_r, v, cb) => (String(v ?? '').trim() ? cb() : cb(new Error('昵称不能为空'))), trigger: 'blur' },
  ],
  email: [{ type: 'email', message: '邮箱格式不正确', trigger: 'blur' }],
  preferredSubjectId: [],
}

const subjects = ref<SubjectBrief[]>([])
const subjectsLoading = ref(false)

async function loadSubjects(): Promise<void> {
  if (subjects.value.length) return
  subjectsLoading.value = true
  try {
    subjects.value = await getSubjects()
  } catch {
    // 学科列表读取失败不阻塞资料编辑，下拉为空即可
  } finally {
    subjectsLoading.value = false
  }
}

function openEdit(): void {
  if (!profile.value) return
  editForm.nickname = profile.value.nickname
  editForm.email = profile.value.email || ''
  editForm.gender = profile.value.gender ?? 0
  editForm.preferredSubjectId = profile.value.preferredSubjectId ?? undefined
  editDialog.value = true
  loadSubjects()
}

async function saveEdit(): Promise<void> {
  if (savingEdit.value) return
  const valid = await editFormRef.value?.validate().catch(() => false)
  if (!valid) return
  savingEdit.value = true
  try {
    profile.value = await updateProfile({
      nickname: editForm.nickname.trim(),
      email: editForm.email.trim() || null,
      gender: editForm.gender,
      avatar: profile.value?.avatar ?? null,
      preferredSubjectId: editForm.preferredSubjectId ?? null,
    })
    userStore.nickname = profile.value.nickname
    ElMessage.success('资料已保存')
    editDialog.value = false
  } catch (err) {
    ElMessage.error(errText(err, '保存失败，请稍后重试'))
  } finally {
    savingEdit.value = false
  }
}

// ===== 修改密码（P-M03） =====
const pwdDialog = ref(false)
const savingPwd = ref(false)
const pwdFormRef = ref<FormInstance>()
const pwdForm = reactive({ oldPassword: '', newPassword: '', confirmPassword: '' })
const pwdRules: FormRules = {
  oldPassword: [{ required: true, message: '请输入原密码', trigger: 'blur' }],
  newPassword: [
    { required: true, message: '请输入新密码', trigger: 'blur' },
    { min: 6, max: 20, message: '新密码长度为 6~20 位', trigger: 'blur' },
    {
      validator: (_r, v, cb) => (v === pwdForm.oldPassword ? cb(new Error('新密码不能与原密码相同')) : cb()),
      trigger: 'blur',
    },
  ],
  confirmPassword: [
    { required: true, message: '请再次输入新密码', trigger: 'blur' },
    {
      validator: (_r, v, cb) => (v !== pwdForm.newPassword ? cb(new Error('两次输入的密码不一致')) : cb()),
      trigger: 'blur',
    },
  ],
}

function openPassword(): void {
  pwdForm.oldPassword = ''
  pwdForm.newPassword = ''
  pwdForm.confirmPassword = ''
  pwdDialog.value = true
}

async function savePassword(): Promise<void> {
  if (savingPwd.value) return
  const valid = await pwdFormRef.value?.validate().catch(() => false)
  if (!valid) return
  savingPwd.value = true
  try {
    await changePassword({ oldPassword: pwdForm.oldPassword, newPassword: pwdForm.newPassword })
    pwdDialog.value = false
    ElMessage.success('密码修改成功，请使用新密码重新登录')
    userStore.clearLocal()
    await router.replace('/auth/login')
  } catch (err) {
    ElMessage.error(errText(err, '密码修改失败，请稍后重试'))
  } finally {
    savingPwd.value = false
  }
}

// ===== 改绑手机号（P-M04） =====
const mobileDialog = ref(false)
const savingMobile = ref(false)
const mobileFormRef = ref<FormInstance>()
const mobileForm = reactive({ oldMobileCode: '', newMobile: '', newMobileCode: '' })
const mobileRules: FormRules = {
  oldMobileCode: [
    { required: true, message: '请输入原手机号验证码', trigger: 'blur' },
    { pattern: /^\d{6}$/, message: '验证码为 6 位数字', trigger: 'blur' },
  ],
  newMobile: [
    { required: true, message: '请输入新手机号', trigger: 'blur' },
    { pattern: /^1[3-9]\d{9}$/, message: '手机号格式不正确', trigger: 'blur' },
  ],
  newMobileCode: [
    { required: true, message: '请输入新手机号验证码', trigger: 'blur' },
    { pattern: /^\d{6}$/, message: '验证码为 6 位数字', trigger: 'blur' },
  ],
}
// 原号验证码发往当前绑定手机号：P-M01 仅返回脱敏号，后端按当前登录用户解析真实号码
const smsOld = useSmsCode(() => profile.value?.mobile ?? '')
const smsNew = useSmsCode(() => mobileForm.newMobile)

function onMobileOpen(): void {
  mobileForm.oldMobileCode = ''
  mobileForm.newMobile = ''
  mobileForm.newMobileCode = ''
}

async function saveMobile(): Promise<void> {
  if (savingMobile.value) return
  const valid = await mobileFormRef.value?.validate().catch(() => false)
  if (!valid) return
  savingMobile.value = true
  try {
    await rebindMobile({
      oldMobileCode: mobileForm.oldMobileCode,
      newMobile: mobileForm.newMobile,
      newMobileCode: mobileForm.newMobileCode,
    })
    mobileDialog.value = false
    ElMessage.success('手机号改绑成功，请使用新手机号重新登录')
    userStore.clearLocal()
    await router.replace('/auth/login')
  } catch (err) {
    ElMessage.error(errText(err, '改绑失败，请稍后重试'))
  } finally {
    savingMobile.value = false
  }
}

// ===== 解绑第三方 / 退出 / 跳转 =====
async function unbind(item: OauthBindingItem): Promise<void> {
  try {
    await ElMessageBox.confirm(`确定解除与「${providerLabel(item.provider)}」的绑定吗？`, '解除绑定', {
      confirmButtonText: '解绑',
      cancelButtonText: '取消',
      type: 'warning',
    })
  } catch {
    return
  }
  try {
    await unbindOauth(item.id)
    ElMessage.success('已解除绑定')
    await loadProfile()
  } catch (err) {
    ElMessage.error(errText(err, '解绑失败，请稍后重试'))
  }
}

async function confirmLogout(): Promise<void> {
  try {
    await ElMessageBox.confirm('退出后需要重新登录；你的学习记录不会丢失。', '退出登录？', {
      confirmButtonText: '退出',
      cancelButtonText: '取消',
      type: 'warning',
    })
  } catch {
    return
  }
  await userStore.logout()
  ElMessage.success('已退出登录')
  await router.push('/')
}

function jump(path: string): void {
  router.push(path)
}

onMounted(() => {
  loadProfile()
})
</script>

<style scoped>
.profile-page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.state-card {
  padding: 28px;
}

/* ===== 个人名片 ===== */
.hero-card {
  position: relative;
  overflow: hidden;
  border-radius: 24px;
  padding: 26px 28px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  flex-wrap: wrap;
  color: #fff;
  background: linear-gradient(120deg, #0a7c72 0%, #14b8a6 52%, #2dd4bf 80%, #22d3ee 100%);
  box-shadow: 0 18px 40px rgba(13, 148, 136, 0.24);
}
.hero-blob {
  position: absolute;
  border-radius: 50%;
  pointer-events: none;
}
.hero-blob.a {
  width: 240px;
  height: 240px;
  right: -60px;
  top: -110px;
  background: radial-gradient(circle at 35% 35%, rgba(255, 255, 255, 0.26), rgba(255, 255, 255, 0.03) 72%);
}
.hero-blob.b {
  width: 160px;
  height: 160px;
  left: 34%;
  bottom: -96px;
  background: radial-gradient(circle at 40% 40%, rgba(34, 211, 238, 0.42), rgba(34, 211, 238, 0.02) 72%);
}
.hero-main {
  position: relative;
  display: flex;
  align-items: center;
  gap: 18px;
  min-width: 0;
}
.avatar-wrap {
  position: relative;
  width: 84px;
  height: 84px;
  border-radius: 50%;
  overflow: hidden;
  flex-shrink: 0;
  cursor: pointer;
  border: 3px solid rgba(255, 255, 255, 0.85);
  background: #fff;
  box-shadow: 0 8px 20px rgba(6, 78, 70, 0.24);
}
.avatar {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.avatar-fallback {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 32px;
  font-weight: 800;
  color: var(--primary-deep);
  background: linear-gradient(160deg, #e7f8f4, #d9f3fa);
}
.avatar-mask {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  font-size: 11px;
  font-weight: 600;
  color: #fff;
  background: rgba(10, 70, 63, 0.56);
  opacity: 0;
  transition: 0.18s;
}
.avatar-wrap:hover .avatar-mask,
.avatar-wrap:focus-visible .avatar-mask,
.avatar-wrap.uploading .avatar-mask {
  opacity: 1;
}
.hidden-input {
  display: none;
}
.hero-info {
  min-width: 0;
}
.name-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}
.name-row h1 {
  font-size: 23px;
  font-weight: 800;
  letter-spacing: 0.3px;
  line-height: 1.3;
}
.chip {
  display: inline-flex;
  align-items: center;
  padding: 2px 9px;
  border-radius: 999px;
  font-size: 11.5px;
  font-weight: 600;
  white-space: nowrap;
}
.chip.light {
  background: rgba(255, 255, 255, 0.22);
  border: 1px solid rgba(255, 255, 255, 0.3);
  color: #fff;
}
.meta-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px 16px;
  margin-top: 8px;
  font-size: 13px;
  opacity: 0.95;
}
.meta-row > span {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.muted-light {
  opacity: 0.78;
}
.hero-actions {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}
.hero-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 38px;
  padding: 0 16px;
  border-radius: 11px;
  font-size: 13.5px;
  font-weight: 600;
  transition: 0.16s;
}
.hero-btn.solid {
  border: none;
  background: #fff;
  color: var(--primary-deep);
  box-shadow: 0 6px 16px rgba(6, 78, 70, 0.18);
}
.hero-btn.solid:hover {
  transform: translateY(-1px);
  box-shadow: 0 9px 20px rgba(6, 78, 70, 0.22);
}
.hero-btn.ghost {
  border: 1px solid rgba(255, 255, 255, 0.45);
  background: rgba(255, 255, 255, 0.14);
  color: #fff;
}
.hero-btn.ghost:hover {
  background: rgba(255, 255, 255, 0.24);
}

/* ===== 学习统计 ===== */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 12px;
}
.stat-card {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 15px 14px;
  background: #fff;
  border-radius: 15px;
  box-shadow: 0 1px 3px rgba(28, 40, 80, 0.05);
  transition: 0.16s;
}
.stat-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-hover);
}
.stat-icon {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.stat-icon.mint {
  color: #0d9488;
  background: #e7f8f4;
}
.stat-icon.sky {
  color: #0891b2;
  background: #e6f6fd;
}
.stat-icon.amber {
  color: #d97706;
  background: #fff7e8;
}
.stat-icon.coral {
  color: #e5614c;
  background: #fdeeea;
}
.stat-num {
  font-size: 20px;
  font-weight: 800;
  line-height: 1.2;
  color: var(--text);
  font-variant-numeric: tabular-nums;
}
.stat-label {
  font-size: 12px;
  color: var(--muted);
  margin-top: 2px;
  white-space: nowrap;
}

/* ===== 主体两列 ===== */
.content-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  gap: 16px;
  align-items: start;
}
.info-card {
  padding: 20px 22px;
}
.info-list {
  display: flex;
  flex-direction: column;
}
.info-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 11px 0;
  border-bottom: 1px dashed var(--line);
  font-size: 14px;
}
.info-row:last-of-type {
  border-bottom: none;
}
.info-row dt {
  color: var(--muted);
  flex-shrink: 0;
}
.info-row dd {
  color: var(--text);
  font-weight: 500;
  text-align: right;
  word-break: break-all;
  display: flex;
  align-items: center;
  gap: 8px;
}
.link-btn {
  border: none;
  background: var(--primary-soft);
  color: var(--primary-deep);
  font-size: 12px;
  font-weight: 600;
  padding: 2px 9px;
  border-radius: 999px;
}
.link-btn:hover {
  background: #d5f2ec;
}
.info-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 16px;
}
.side-col {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.secure-card,
.quick-card {
  padding: 20px 22px;
}
.secure-list {
  list-style: none;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.secure-list li {
  display: flex;
  align-items: center;
  gap: 11px;
  padding: 9px 0;
}
.secure-icon {
  width: 36px;
  height: 36px;
  border-radius: 11px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--primary-soft);
  color: var(--primary-deep);
  flex-shrink: 0;
}
.secure-text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  line-height: 1.4;
}
.secure-text b {
  font-size: 13.5px;
  font-weight: 600;
  color: var(--text);
}
.secure-text span {
  font-size: 12px;
  color: var(--muted);
}
.btn.danger:hover {
  border-color: #f2b8b8;
  color: var(--bad);
}
.oauth-tip {
  margin-top: 8px;
  padding-top: 10px;
  border-top: 1px dashed var(--line);
  font-size: 12px;
  color: var(--muted);
}
.quick-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}
.quick-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 13px 4px;
  border: 1px solid var(--line);
  border-radius: 13px;
  background: #fbfefd;
  color: #31433f;
  font-size: 12.5px;
  font-weight: 500;
  transition: 0.15s;
}
.quick-item .el-icon {
  color: var(--primary);
}
.quick-item:hover {
  border-color: var(--primary);
  background: var(--primary-soft);
  color: var(--primary-deep);
  transform: translateY(-1px);
}

.logout-row {
  display: flex;
  justify-content: center;
  padding: 4px 0 8px;
}
.logout-btn {
  color: var(--bad);
  border-color: #f4d3d3;
  background: #fff;
  padding: 9px 26px;
}
.logout-btn:hover {
  color: var(--bad);
  border-color: var(--bad);
  background: var(--danger-bg);
}

/* ===== 弹窗 ===== */
.full {
  width: 100%;
}
.dialog-tip {
  font-size: 12.5px;
  color: var(--muted);
  line-height: 1.6;
  padding: 9px 12px;
  border-radius: 10px;
  background: #f4faf8;
  margin-top: -2px;
}
.code-row {
  display: flex;
  gap: 9px;
  width: 100%;
}
.code-row :deep(.el-input) {
  flex: 1;
  min-width: 0;
}
.send-btn {
  flex-shrink: 0;
  min-width: 104px;
  height: 32px;
  border-radius: 9px;
  border: 1px solid #bfe9e1;
  background: var(--primary-soft);
  color: var(--primary-deep);
  font-weight: 600;
  font-size: 12.5px;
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

@media (max-width: 1240px) {
  .stats-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
@media (max-width: 960px) {
  .content-grid {
    grid-template-columns: 1fr;
  }
}
@media (max-width: 760px) {
  .hero-card {
    padding: 20px 18px;
    align-items: flex-start;
  }
  .hero-main {
    gap: 13px;
  }
  .avatar-wrap {
    width: 68px;
    height: 68px;
  }
  .name-row h1 {
    font-size: 19px;
  }
  .hero-actions {
    width: 100%;
  }
  .hero-actions .hero-btn {
    flex: 1;
    justify-content: center;
  }
  .stats-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }
  .stat-card {
    padding: 13px 12px;
  }
  .stat-num {
    font-size: 18px;
  }
  .quick-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>