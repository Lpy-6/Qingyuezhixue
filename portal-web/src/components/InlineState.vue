<template>
  <div class="inline-state">
    <el-icon v-if="state === 'loading'" class="is-loading"><Loading /></el-icon>
    <span>{{ text }}</span>
    <button v-if="state === 'error'" class="retry-link" type="button" @click="emit('retry')">重试</button>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { Loading } from '@element-plus/icons-vue'

/** 卡片内的加载中 / 加载失败 / 空态提示（开发规范：加载、失败、空数据均需有反馈） */
const props = withDefaults(
  defineProps<{
    state: 'loading' | 'error' | 'empty'
    text?: string
  }>(),
  { text: '' },
)

const emit = defineEmits<{ retry: [] }>()

const DEFAULT_TEXT: Record<'loading' | 'error' | 'empty', string> = {
  loading: '加载中…',
  error: '加载失败，请稍后重试',
  empty: '暂无数据',
}

const text = computed(() => props.text || DEFAULT_TEXT[props.state])
</script>

<style scoped>
.inline-state {
  min-height: 96px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: var(--muted);
  font-size: 13px;
}
.retry-link {
  border: none;
  background: none;
  color: var(--primary);
  font-size: 13px;
  padding: 0 2px;
}
.retry-link:hover {
  text-decoration: underline;
}
</style>
