<template>
  <div class="page-empty">
    <div class="card empty">
      <p class="empty-title">{{ title }}</p>
      <p v-if="description" class="empty-desc">{{ description }}</p>
      <p class="empty-tip">{{ emptyText }}</p>
    </div>
  </div>
</template>

<script setup lang="ts">
withDefaults(
  defineProps<{
    title: string
    description?: string
    emptyText?: string
  }>(),
  {
    description: '',
    emptyText: '页面开发中，待接口接入后开放',
  },
)
</script>

<style scoped>
/* 空态对齐原型 .card + .empty：白卡片居中灰字 */
.card {
  background: var(--card);
  border-radius: var(--radius);
  box-shadow: 0 1px 3px rgba(28, 40, 80, 0.05);
}
.empty {
  text-align: center;
  padding: 48px 20px;
}
.empty-title {
  font-size: 16px;
  font-weight: 700;
  color: var(--text);
  margin-bottom: 6px;
}
.empty-desc {
  color: var(--muted);
  font-size: 13px;
}
.empty-tip {
  color: var(--muted);
  font-size: 13px;
  margin-top: 14px;
}
</style>
