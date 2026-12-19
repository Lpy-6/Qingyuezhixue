<template>
  <div class="week-chart">
    <div v-if="state !== 'ready'" class="chart-area">
      <InlineState :state="state" @retry="emit('retry')" />
    </div>
    <template v-else-if="items.length">
      <div class="chart-area">
        <div
          v-for="(item, index) in items"
          :key="item.date"
          class="chart-col"
          :class="{ today: index === items.length - 1 }"
        >
          <span class="chart-value">{{ item.count || '' }}</span>
          <div class="chart-bar" :style="{ height: barHeight(item.count) }"></div>
          <span class="chart-label">{{ formatDate(item.date) }}</span>
        </div>
      </div>
      <p class="muted small chart-tip">今日已刷 {{ todayCount }} 题</p>
    </template>
    <div v-else class="chart-area">
      <InlineState state="empty" text="近 7 天还没有练习记录" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import type { WeekTrendItem } from '@/types/api'
import InlineState from '@/components/InlineState.vue'

/** 近 7 天练习量柱状图（按日展示，今日高亮） */
const props = defineProps<{
  items: WeekTrendItem[]
  todayCount: number
  state: 'loading' | 'error' | 'ready'
}>()

const emit = defineEmits<{ retry: [] }>()

const BAR_MAX_HEIGHT = 72

const maxCount = computed(() => Math.max(1, ...props.items.map((item) => item.count)))

function barHeight(count: number): string {
  return `${Math.round((count / maxCount.value) * BAR_MAX_HEIGHT) + 3}px`
}

/** 接口日期为 YYYY-MM-DD，直接按字符串截取，避免时区换算偏移 */
function formatDate(date: string): string {
  const [, month, day] = date.split('-')
  return `${Number(month)}/${Number(day)}`
}
</script>

<style scoped>
/* 图表区高度固定，加载 / 失败 / 空态切换时卡片不跳动 */
.chart-area {
  height: 110px;
  padding: 6px 4px 0;
  display: flex;
  align-items: flex-end;
  gap: 8px;
}
.chart-area :deep(.inline-state) {
  width: 100%;
  min-height: 0;
  height: 100%;
}
.chart-col {
  flex: 1;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-end;
  gap: 5px;
}
.chart-bar {
  width: 100%;
  max-width: 30px;
  background: linear-gradient(180deg, #5eead4, var(--primary));
  border-radius: 6px 6px 2px 2px;
  min-height: 3px;
  transition: height 0.4s;
}
.chart-value {
  font-size: 10.5px;
  color: var(--muted);
}
.chart-label {
  font-size: 10.5px;
  color: var(--muted);
}
.chart-col.today .chart-bar {
  background: linear-gradient(180deg, #ffb45e, #ff8a5e);
}
.chart-col.today .chart-label {
  color: var(--mid);
  font-weight: 700;
}
.chart-tip {
  margin-top: 8px;
}
</style>
