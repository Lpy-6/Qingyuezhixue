<template>
  <div class="page">
    <div class="card settings-card">
      <h3>基本信息设置</h3>
      <el-form v-loading="loading" :model="form" label-width="120px" label-position="top" class="form">
        <el-form-item label="平台名称（必填，显示在浏览器标题与 Logo 旁）" required>
          <el-input v-model="form.siteName" maxlength="50" show-word-limit />
        </el-form-item>
        <el-form-item label="平台描述">
          <el-input v-model="form.siteDescription" type="textarea" :rows="4" maxlength="1000" show-word-limit />
        </el-form-item>
        <el-form-item label="Logo（建议 256×256，JPG/PNG，≤2MB）">
          <div class="image-field">
            <div class="preview">
              <img v-if="form.logoUrl" :src="form.logoUrl" alt="Logo 预览" class="preview-img" />
              <div v-else class="preview-empty">
                <el-icon :size="22"><Picture /></el-icon>
              </div>
            </div>
            <div class="image-actions">
              <div class="btn-row">
                <el-button size="small" type="primary" plain :loading="uploading === 'logo'" :icon="Picture" @click="pickFile('logo')">
                  {{ form.logoUrl ? '更换 Logo' : '上传 Logo' }}
                </el-button>
                <el-button
                  v-if="form.logoUrl"
                  size="small"
                  text
                  type="danger"
                  :icon="Delete"
                  :disabled="uploading !== ''"
                  @click="form.logoUrl = ''"
                >
                  移除
                </el-button>
              </div>
              <p class="image-tip">
                <span v-if="form.logoUrl" class="image-link">{{ form.logoUrl }}</span>
                <span v-else>未设置时侧边栏品牌区显示默认文字标识</span>
              </p>
            </div>
          </div>
        </el-form-item>
        <el-form-item label="默认头像（用户未设置头像时显示）">
          <div class="image-field">
            <div class="preview">
              <img v-if="form.defaultAvatar" :src="form.defaultAvatar" alt="默认头像预览" class="preview-img round" />
              <div v-else class="preview-empty">
                <el-icon :size="22"><AvatarIcon /></el-icon>
              </div>
            </div>
            <div class="image-actions">
              <div class="btn-row">
                <el-button
                  size="small"
                  type="primary"
                  plain
                  :loading="uploading === 'avatar'"
                  :icon="AvatarIcon"
                  @click="pickFile('avatar')"
                >
                  {{ form.defaultAvatar ? '更换头像' : '上传头像' }}
                </el-button>
                <el-button
                  v-if="form.defaultAvatar"
                  size="small"
                  text
                  type="danger"
                  :icon="Delete"
                  :disabled="uploading !== ''"
                  @click="form.defaultAvatar = ''"
                >
                  移除
                </el-button>
              </div>
              <p class="image-tip">
                <span v-if="form.defaultAvatar" class="image-link">{{ form.defaultAvatar }}</span>
                <span v-else>未设置时使用系统默认头像</span>
              </p>
            </div>
          </div>
        </el-form-item>
        <!-- 隐藏的文件选择入口：点「上传/更换」直接唤起系统文件选择器 -->
        <input
          ref="logoInputRef"
          type="file"
          accept="image/jpeg,image/png"
          class="hidden-input"
          @change="onFileChange"
        />
        <input
          ref="avatarInputRef"
          type="file"
          accept="image/jpeg,image/png"
          class="hidden-input"
          @change="onFileChange"
        />
        <div class="actions">
          <el-button type="danger" plain :icon="RefreshLeft" @click="onReset">重置（恢复默认值）</el-button>
          <el-button type="primary" :loading="saving" :icon="Check" @click="onSave">保存设置</el-button>
        </div>
      </el-form>
    </div>
    <p class="foot-note">
      阈值类参数（面试配额 / 题量 / 超时 / 判分通过线等）为系统固定常量，不提供任何配置接口（结论 118 / D6）。
    </p>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Picture, Avatar as AvatarIcon, Check, Delete, RefreshLeft } from '@element-plus/icons-vue'
import { getSettings, resetSettings, updateSettings } from '@/api/setting'
import { uploadImage } from '@/api/file'
import { SETTINGS_UPDATED_EVENT } from '@/settings-events'

type ImageKind = 'logo' | 'avatar'

/** 前端仅做体验性预检（类型/大小），最终以后端 A-F01 校验为准（规范：业务判定以后端为准） */
const IMAGE_MAX_BYTES = 2 * 1024 * 1024

const loading = ref(false)
const saving = ref(false)
const uploading = ref<ImageKind | ''>('')
const logoInputRef = ref<HTMLInputElement>()
const avatarInputRef = ref<HTMLInputElement>()
const form = reactive<{
  siteName: string
  siteDescription: string
  logoUrl: string
  defaultAvatar: string
}>({ siteName: '', siteDescription: '', logoUrl: '', defaultAvatar: '' })

onMounted(async () => {
  loading.value = true
  try {
    const settings = await getSettings()
    applyView(settings)
  } catch (error) {
    const err = error as { code?: number; message?: string }
    ElMessage.error(err.message ?? '设置加载失败，请稍后重试')
  } finally {
    loading.value = false
  }
})

function applyView(view: {
  siteName: string
  siteDescription: string | null
  logoUrl: string | null
  defaultAvatar: string | null
}): void {
  form.siteName = view.siteName
  form.siteDescription = view.siteDescription ?? ''
  form.logoUrl = view.logoUrl ?? ''
  form.defaultAvatar = view.defaultAvatar ?? ''
}

/** 点「上传/更换」→ 唤起对应隐藏 input 的系统文件选择器 */
function pickFile(kind: ImageKind): void {
  if (uploading.value !== '') return
  ;(kind === 'logo' ? logoInputRef : avatarInputRef).value?.click()
}

async function onFileChange(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  // 由触发事件的隐藏 input 反推本次上传的是 Logo 还是默认头像
  const kind: ImageKind = input === logoInputRef.value ? 'logo' : 'avatar'
  input.value = ''
  if (!file) return
  if (!['image/jpeg', 'image/png'].includes(file.type)) {
    ElMessage.warning('仅支持 JPG / PNG 格式的图片')
    return
  }
  if (file.size > IMAGE_MAX_BYTES) {
    ElMessage.warning('图片大小不能超过 2MB')
    return
  }
  uploading.value = kind
  try {
    const url = await uploadImage(file)
    // 预览立即指向新上传对象（UUID 对象名，不受浏览器缓存影响）
    if (kind === 'logo') {
      form.logoUrl = url
    } else {
      form.defaultAvatar = url
    }
    ElMessage.success('图片已上传，点击「保存设置」后正式生效')
  } catch (error) {
    const err = error as { code?: number; message?: string }
    ElMessage.error(err.message ?? '图片上传失败，请稍后重试')
  } finally {
    uploading.value = ''
  }
}

async function onSave(): Promise<void> {
  if (!form.siteName.trim()) {
    ElMessage.warning('平台名称不能为空')
    return
  }
  saving.value = true
  try {
    const view = await updateSettings({
      siteName: form.siteName.trim(),
      siteDescription: form.siteDescription.trim() || undefined,
      logoUrl: form.logoUrl.trim() || undefined,
      defaultAvatar: form.defaultAvatar.trim() || undefined,
    })
    applyView(view)
    window.dispatchEvent(new CustomEvent(SETTINGS_UPDATED_EVENT, { detail: view }))
    ElMessage.success('设置已保存')
  } catch (error) {
    const err = error as { code?: number; message?: string }
    ElMessage.error(err.message ?? '保存失败，请稍后重试')
  } finally {
    saving.value = false
  }
}

async function onReset(): Promise<void> {
  try {
    await ElMessageBox.confirm(
      '将恢复平台名称、描述、Logo 与默认头像的默认值。',
      '恢复默认值？',
      { confirmButtonText: '重置', cancelButtonText: '取消', type: 'warning' },
    )
  } catch {
    return
  }
  try {
    const view = await resetSettings()
    applyView(view)
    window.dispatchEvent(new CustomEvent(SETTINGS_UPDATED_EVENT, { detail: view }))
    ElMessage.success('已恢复默认值')
  } catch (error) {
    const err = error as { code?: number; message?: string }
    ElMessage.error(err.message ?? '操作失败，请稍后重试')
  }
}
</script>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.card {
  background: var(--card);
  border-radius: var(--radius);
  box-shadow: 0 1px 3px rgba(28, 40, 80, 0.05);
  padding: 20px 24px;
}
.settings-card {
  max-width: 640px;
}
h3 {
  margin: 0 0 16px;
  font-size: 16px;
}
.form :deep(.el-form-item__label) {
  font-weight: 600;
}
.hidden-input {
  display: none;
}
/* ===== 图片上传项：预览 + 更换按钮 ===== */
.image-field {
  display: flex;
  align-items: center;
  gap: 16px;
}
.preview {
  width: 72px;
  height: 72px;
  flex-shrink: 0;
  border-radius: 10px;
  overflow: hidden;
  background: #f5f7fb;
}
.preview-img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.preview-img.round {
  border-radius: 50%;
}
.preview-empty {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #b3bbc9;
  border: 1px dashed #d5dbe6;
  border-radius: inherit;
  box-sizing: border-box;
}
.image-actions {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}
.btn-row {
  display: flex;
  align-items: center;
  gap: 4px;
}
.image-tip {
  margin: 0;
  font-size: 12px;
  color: var(--muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  max-width: 380px;
}
.image-link {
  font-family: Consolas, Monaco, monospace;
}
.actions {
  display: flex;
  gap: 10px;
  margin-top: 8px;
}
.foot-note {
  color: var(--muted);
  font-size: 12px;
}
</style>
