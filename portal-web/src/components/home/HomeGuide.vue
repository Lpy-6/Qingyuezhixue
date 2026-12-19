<template>
  <el-dialog
    :model-value="visible"
    class="guide-dialog"
    :close-on-click-modal="false"
    @update:model-value="onVisibilityChange"
  >
    <template #header>
      <button v-if="step < GUIDE_STEP_COUNT" class="guide-close" type="button" aria-label="跳过引导" @click="emit('confirm', '')">
        ×
      </button>
    </template>
    <div class="guide-steps">
      <i v-for="index in GUIDE_STEP_COUNT" :key="index" :class="{ on: index <= step }"></i>
    </div>
    <div class="guide-body">
      <div class="guide-icon">
        <el-icon :size="30"><component :is="currentStep.icon" /></el-icon>
      </div>
      <h4>{{ currentStep.title }}</h4>
      <p>{{ currentStep.desc }}</p>
      <p v-if="currentStep.tip" class="guide-tip">{{ currentStep.tip }}</p>
    </div>
    <template v-if="step === 1">
      <button class="btn primary block" type="button" @click="step = 2">下一步</button>
    </template>
    <template v-else-if="step === 2">
      <button class="btn primary block" type="button" @click="emit('confirm', '/questions')">去刷题</button>
      <button class="btn ghost block guide-second" type="button" @click="step = 3">稍后再说</button>
    </template>
    <template v-else>
      <button class="btn primary block" type="button" @click="emit('confirm', '/interview')">去 AI 面试</button>
      <button class="btn ghost block guide-second" type="button" @click="emit('confirm', '')">以后再说</button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import type { Component } from 'vue'
import { ChatDotRound, EditPen, Guide } from '@element-plus/icons-vue'

/**
 * 新手引导三步弹窗（需求 3.9 / 结论 71）：选择技术方向 → 开始刷题 → AI 面试。
 * 完成或跳过均由父页面落库，之后不再展示。
 */
const GUIDE_STEP_COUNT = 3

const props = defineProps<{
  visible: boolean
}>()

/** target 为空表示跳过（不跳转） */
const emit = defineEmits<{
  confirm: [target: string]
}>()

interface GuideStep {
  title: string
  desc: string
  tip?: string
  icon: Component
}

const steps: GuideStep[] = [
  {
    title: '第 1 步 · 选择你的技术方向',
    desc: '方向决定了学习路线、刷题范围与面试模板',
    tip: '平台预置 9 个学科，一期内容以 Java 后端为主',
    icon: Guide,
  },
  {
    title: '第 2 步 · 开始刷题',
    desc: '按阶段顺序或随机练习，每题即时判分，错题自动进入错题本',
    icon: EditPen,
  },
  {
    title: '第 3 步 · 用 AI 面试检验自己',
    desc: '逐题对话式模拟面试，支持语音作答与播报，结束后生成维度报告',
    tip: '每日 5 次，单题 5 分钟，题量自选',
    icon: ChatDotRound,
  },
]

const step = ref(1)
const currentStep = computed(() => steps[step.value - 1])

watch(
  () => props.visible,
  (visible) => {
    if (visible) step.value = 1
  },
)

function onVisibilityChange(visible: boolean): void {
  if (!visible) emit('confirm', '')
}
</script>

<style>
.guide-dialog {
  width: 420px;
  max-width: calc(100vw - 32px);
  border-radius: 18px;
  padding: 26px 24px 24px;
}
.guide-dialog .el-dialog__header {
  position: absolute;
  top: 14px;
  right: 14px;
  margin: 0;
  padding: 0;
}
.guide-close {
  border: none;
  background: none;
  color: #a3abb9;
  font-size: 22px;
  line-height: 1;
  padding: 4px;
}
.guide-close:hover {
  color: var(--text);
}
.guide-steps {
  display: flex;
  justify-content: center;
  gap: 6px;
  margin-bottom: 18px;
}
.guide-steps i {
  width: 22px;
  height: 5px;
  border-radius: 3px;
  background: var(--line);
}
.guide-steps i.on {
  background: var(--primary);
}
.guide-body {
  text-align: center;
  padding: 4px 4px 20px;
}
.guide-icon {
  width: 64px;
  height: 64px;
  margin: 4px auto 14px;
  border-radius: 18px;
  background: var(--primary-soft);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--primary);
}
.guide-body h4 {
  font-size: 17px;
  margin-bottom: 6px;
}
.guide-body p {
  font-size: 13px;
  color: var(--muted);
}
.guide-tip {
  margin-top: 8px;
  font-size: 12.5px !important;
}
.guide-second {
  margin-top: 8px;
}
</style>
