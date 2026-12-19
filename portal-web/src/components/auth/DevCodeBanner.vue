<template>
  <div class="dev-code-banner" role="status">
    <span class="badge">开发模式</span>
    <div class="text">
      <span class="label">本次验证码</span>
      <b class="code">{{ code }}</b>
    </div>
    <button class="copy-btn" type="button" @click="copy">
      <el-icon :size="14"><CopyDocument /></el-icon>复制
    </button>
  </div>
  <p class="dev-code-tip">验证码 5 分钟内有效，已同步写入后端日志（SMS-MOCK）。</p>
</template>

<script setup lang="ts">
import { ElMessage } from 'element-plus'
import { CopyDocument } from '@element-plus/icons-vue'

/** 开发 mock 模式验证码直显条：发送验证码成功后出现在表单上方 */
const props = defineProps<{ code: string }>()

async function copy(): Promise<void> {
  try {
    await navigator.clipboard.writeText(props.code)
    ElMessage.success('验证码已复制')
  } catch {
    ElMessage.info(`验证码：${props.code}`)
  }
}
</script>

<style scoped>
.dev-code-banner {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 14px;
  margin-bottom: 8px;
  border-radius: 14px;
  border: 1.5px dashed #6fd8ca;
  background: linear-gradient(135deg, #e7f8f4, #e6f6fd);
  box-shadow: 0 6px 16px rgba(20, 184, 166, 0.12);
}
.badge {
  flex-shrink: 0;
  font-size: 11px;
  font-weight: 700;
  color: #fff;
  padding: 3px 8px;
  border-radius: 999px;
  background: linear-gradient(135deg, #14b8a6, #2dd4bf);
  letter-spacing: 0.3px;
}
.text {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: baseline;
  gap: 8px;
}
.label {
  font-size: 12px;
  color: var(--muted);
  flex-shrink: 0;
}
.code {
  font-size: 22px;
  font-weight: 800;
  letter-spacing: 4px;
  color: var(--primary-deep);
  font-variant-numeric: tabular-nums;
  line-height: 1.2;
}
.copy-btn {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 3px;
  height: 28px;
  padding: 0 10px;
  border-radius: 9px;
  border: 1px solid #bfe9e1;
  background: #fff;
  color: var(--primary-deep);
  font-size: 12px;
  font-weight: 600;
  transition: 0.15s;
}
.copy-btn:hover {
  background: var(--primary-soft);
  border-color: var(--primary);
}
.dev-code-tip {
  font-size: 11.5px;
  color: var(--muted);
  margin: -2px 2px 14px;
  line-height: 1.5;
}
</style>