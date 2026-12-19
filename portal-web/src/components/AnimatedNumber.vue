<template>
  <span class="animated-number">{{ text }}</span>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'

/** 数字递增动画（首页 Hero 平台数据）；value 为 null 时显示占位符 */
const props = withDefaults(
  defineProps<{
    value: number | null
    suffix?: string
    duration?: number
  }>(),
  { suffix: '', duration: 900 },
)

const current = ref(0)
// 系统开启「减少动态效果」时直接呈现最终值
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
const text = computed(() =>
  props.value == null ? '--' : `${Math.round(current.value * 10) / 10}${props.suffix}`,
)

let frame = 0

function animateTo(target: number): void {
  cancelAnimationFrame(frame)
  if (reducedMotion) {
    current.value = target
    return
  }
  const from = current.value
  const start = performance.now()
  const step = (now: number) => {
    const progress = Math.min(1, (now - start) / props.duration)
    current.value = from + (target - from) * (1 - Math.pow(1 - progress, 3))
    if (progress < 1) frame = requestAnimationFrame(step)
  }
  frame = requestAnimationFrame(step)
}

watch(
  () => props.value,
  (value) => {
    if (value != null) animateTo(value)
  },
  { immediate: true },
)

onBeforeUnmount(() => cancelAnimationFrame(frame))
</script>
