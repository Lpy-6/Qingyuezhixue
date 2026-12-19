<template>
  <div class="home">
    <!-- Hero 首屏：主标题 + 平台数据（P-H01，数字递增动画） -->
    <section class="hero">
      <h1 class="hero-title">{{ PLATFORM_NAME }}</h1>
      <p class="hero-sub">{{ PLATFORM_DESC }}</p>
      <div class="hero-actions">
        <button class="btn light" type="button" @click="go('/questions')">海量题库</button>
        <button class="btn light" type="button" @click="go('/interview')">开始 AI 面试</button>
      </div>
      <div class="hero-stats">
        <div v-for="stat in heroStats" :key="stat.label" class="hero-stat">
          <AnimatedNumber class="hero-stat-value" :value="stat.value" :suffix="stat.suffix" />
          <span class="hero-stat-label">{{ stat.label }}</span>
        </div>
      </div>
      <button v-if="platformState === 'error'" class="hero-retry" type="button" @click="loadPlatformStats">
        平台数据加载失败，点击重试
      </button>
    </section>

    <!-- 快速开始 -->
    <h3 class="sec-title">快速开始</h3>
    <div class="quick-grid">
      <button
        v-for="card in quickStartCards"
        :key="card.title"
        class="quick-card"
        type="button"
        @click="go(card.path)"
      >
        <span class="quick-icon" :class="`tone-${card.tone}`">
          <el-icon :size="22"><component :is="card.icon" /></el-icon>
        </span>
        <span class="quick-title">{{ card.title }}</span>
        <span class="quick-desc">{{ card.desc }}</span>
        <el-icon class="quick-arrow" :size="16"><ArrowRight /></el-icon>
      </button>
    </div>

    <!-- 核心功能 -->
    <h3 class="sec-title">核心功能</h3>
    <div class="quick-grid">
      <button
        v-for="card in coreCards"
        :key="card.title"
        class="quick-card"
        type="button"
        @click="go(card.path)"
      >
        <span class="quick-icon" :class="`tone-${card.tone}`">
          <el-icon :size="22"><component :is="card.icon" /></el-icon>
        </span>
        <span class="quick-title">{{ card.title }}</span>
        <span class="quick-desc">{{ card.desc }}</span>
        <el-icon class="quick-arrow" :size="16"><ArrowRight /></el-icon>
      </button>
    </div>

    <!-- 学习统计 + 近 7 天练习（P-H03，需登录） -->
    <div class="home-two">
      <section class="card">
        <h3 class="card-title">学习统计</h3>
        <div v-if="isGuest" class="guest-tip">
          <span>登录后查看你的学习统计</span>
          <button class="btn primary tiny" type="button" @click="go('/auth/login')">去登录</button>
        </div>
        <template v-else-if="learningState === 'error'">
          <InlineState state="error" @retry="loadLearningOverview" />
        </template>
        <template v-else>
          <div v-loading="learningState === 'loading'" class="stats-grid">
            <div class="stat-item">
              <b>{{ learning?.learningStats.consecutiveDays ?? '--' }}</b>
              <span>连续学习天数</span>
            </div>
            <div class="stat-item">
              <b>{{ accuracyText }}</b>
              <span>练习正确率</span>
            </div>
            <div class="stat-item">
              <b>{{ learning?.learningStats.totalPracticeCount ?? '--' }}</b>
              <span>总练习数</span>
            </div>
          </div>
          <p class="muted small stats-note">正确率按作答次数统计，含重复练习</p>
          <button class="btn tiny" type="button" @click="go('/profile/study')">查看全部</button>
        </template>
      </section>
      <section class="card">
        <h3 class="card-title">近 7 天练习</h3>
        <div v-if="isGuest" class="guest-tip">
          <span>登录后查看近 7 天练习情况</span>
          <button class="btn primary tiny" type="button" @click="go('/auth/login')">去登录</button>
        </div>
        <WeekChart
          v-else
          :items="learning?.weekTrend ?? []"
          :today-count="learning?.todayCount ?? 0"
          :state="learningState === 'ready' ? 'ready' : learningState"
          @retry="loadLearningOverview"
        />
      </section>
    </div>

    <!-- 热门阶段（P-H02，公开） -->
    <h3 class="sec-title">热门阶段</h3>
    <div v-if="hotState !== 'ready'" class="card">
      <InlineState :state="hotState" @retry="loadHotStages" />
    </div>
    <div v-else-if="!hotStages.length" class="card">
      <InlineState state="empty" text="暂无已上架题目的阶段" />
    </div>
    <div v-else class="stage-grid">
      <button v-for="stage in hotStages" :key="stage.stageId" class="hot-card" type="button" @click="openStage(stage)">
        <span class="hot-title">{{ stage.subjectName }} · {{ stage.stageName }}</span>
        <span class="hot-meta">
          <span class="tag primary">{{ stage.questionCount }} 道已上架题目</span>
          <span class="muted">点击进入练习</span>
        </span>
        <el-icon class="hot-arrow" :size="16"><ArrowRight /></el-icon>
      </button>
    </div>

    <!-- AI 面试介绍 -->
    <section class="iv-intro">
      <div class="iv-intro-left">
        <h3>AI 模拟面试</h3>
        <ul class="sell-list">
          <li v-for="point in interviewPoints" :key="point">
            <el-icon :size="14"><Check /></el-icon>
            <span>{{ point }}</span>
          </li>
        </ul>
        <button class="btn primary" type="button" @click="go('/interview')">立即体验</button>
      </div>
      <div class="iv-demo">
        <p class="demo-bubble ai">你好，我是 AI 面试官。请介绍一下你最有参与感的项目。</p>
        <p class="demo-bubble me">我负责订单模块，最大的困难是超卖问题……</p>
        <p class="demo-bubble ai">回答不错。追问一下：如果让你重构它，你会优先改哪一块？</p>
      </div>
    </section>

    <!-- 页脚 -->
    <footer class="site-footer">
      <div class="footer-col">
        <b>产品</b>
        <RouterLink v-for="link in productLinks" :key="link.path" :to="link.path">{{ link.label }}</RouterLink>
      </div>
      <div class="footer-col">
        <b>支持</b>
        <button v-for="label in placeholderLinks" :key="label" class="footer-link" type="button" @click="onPlaceholderLink">
          {{ label }}
        </button>
      </div>
      <div class="footer-col">
        <b>关于</b>
        <button class="footer-link" type="button" @click="onPlaceholderLink">关于我们</button>
        <RouterLink to="/legal/user">用户协议</RouterLink>
        <RouterLink to="/legal/privacy">隐私政策</RouterLink>
      </div>
      <p class="footer-copy">
        © {{ currentYear }} {{ PLATFORM_NAME }} · 机构自用学员平台 ·
        <a :href="adminUrl" target="_blank" rel="noopener noreferrer">管理后台</a>
      </p>
    </footer>

    <!-- 新手引导（登录且未完成时弹出） -->
    <HomeGuide :visible="guideVisible" @confirm="finishGuideAndGo" />
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import type { Component } from 'vue'
import { ElMessage } from 'element-plus'
import {
  ArrowRight,
  ChatDotRound,
  Check,
  EditPen,
  Guide,
  Lightning,
  Reading,
  VideoPlay,
} from '@element-plus/icons-vue'
import AnimatedNumber from '@/components/AnimatedNumber.vue'
import InlineState from '@/components/InlineState.vue'
import WeekChart from '@/components/WeekChart.vue'
import HomeGuide from '@/components/home/HomeGuide.vue'
import { finishGuide, getHotStages, getLearningOverview, getPlatformStats } from '@/api/home'
import { useUserStore } from '@/store/user'
import type { HotStage, LearningOverview, PlatformStats } from '@/types/api'

type LoadState = 'loading' | 'error' | 'ready'

/** 站点标题与副标题：学员端暂无公开的站点信息接口（04 未定义），先使用固定文案 */
const PLATFORM_NAME = '轻悦智学'
const PLATFORM_DESC = '机构自用学员平台：看路线 · 刷题 · AI 模拟面试'
/** 好评率全系统无评价入口、无数据来源，接口恒返回 null，按原型展示占位值（结论 113 / D4-3） */
const GOOD_RATE_PLACEHOLDER = 98

interface EntryCard {
  title: string
  desc: string
  icon: Component
  tone: 'primary' | 'sky' | 'amber' | 'coral'
  path: string
}

const quickStartCards: EntryCard[] = [
  { title: '随机练习 10 题', desc: '打乱顺序 · 即时判分', icon: Lightning, tone: 'primary', path: '/practice?mode=random' },
  { title: '开始 AI 面试', desc: '逐题对话 · 维度报告', icon: ChatDotRound, tone: 'sky', path: '/interview' },
  { title: '继续上次学习', desc: '本地存档续做', icon: VideoPlay, tone: 'amber', path: '/practice?resume=1' },
  { title: '规划学习路线', desc: '学科 → 路线 → 课程', icon: Guide, tone: 'coral', path: '/routes' },
]

const coreCards: EntryCard[] = [
  { title: '海量题库', desc: '四种题型 · 顺序 / 随机', icon: Reading, tone: 'primary', path: '/questions' },
  { title: 'AI 模拟面试', desc: '语音作答 · 实时评分', icon: ChatDotRound, tone: 'sky', path: '/interview' },
  { title: '刷题练习', desc: '错题归集 · 专项重练', icon: EditPen, tone: 'amber', path: '/questions' },
  { title: '学习路线', desc: '跳转 B 站 · 已学勾选', icon: Guide, tone: 'coral', path: '/routes' },
]

const interviewPoints = [
  '智能出题：按维度权重抽题，不足 AI 补生成',
  '实时评分：逐题 0–10 分，支持语音作答',
  '面试报告：六维雷达 + 逐题点评',
  '海量知识：弱项直通专项重练',
]

const productLinks = [
  { label: '学习路线', path: '/routes' },
  { label: '题库', path: '/questions' },
  { label: 'AI 面试', path: '/interview' },
]

/** 支持组外链本期为占位，不开发对应页面（需求 3.9） */
const placeholderLinks = ['帮助中心', '意见反馈', '联系我们']

const router = useRouter()
const userStore = useUserStore()
const currentYear = new Date().getFullYear()
const adminUrl = import.meta.env.VITE_ADMIN_URL as string | undefined

const isGuest = computed(() => !userStore.loggedIn())

const platformStats = ref<PlatformStats | null>(null)
const platformState = ref<LoadState>('loading')
const hotStages = ref<HotStage[]>([])
const hotState = ref<LoadState>('loading')
const learning = ref<LearningOverview | null>(null)
const learningState = ref<LoadState>('loading')
const guideVisible = ref(false)

const heroStats = computed(() => [
  { label: '精选面试题', value: platformStats.value?.interviewQuestionCount ?? null, suffix: '' },
  { label: '注册学员', value: platformStats.value?.studentCount ?? null, suffix: '' },
  { label: 'AI 面试次数', value: platformStats.value?.interviewCount ?? null, suffix: '' },
  { label: '好评率（占位）', value: GOOD_RATE_PLACEHOLDER, suffix: '%' },
])

const accuracyText = computed(() => {
  const rate = learning.value?.learningStats.accuracyRate
  return rate == null ? '--' : `${rate}%`
})

async function loadPlatformStats(): Promise<void> {
  platformState.value = 'loading'
  try {
    platformStats.value = await getPlatformStats()
    platformState.value = 'ready'
  } catch {
    platformState.value = 'error'
  }
}

async function loadHotStages(): Promise<void> {
  hotState.value = 'loading'
  try {
    hotStages.value = await getHotStages()
    hotState.value = 'ready'
  } catch {
    hotState.value = 'error'
  }
}

async function loadLearningOverview(): Promise<void> {
  learningState.value = 'loading'
  try {
    learning.value = await getLearningOverview()
    learningState.value = 'ready'
    guideVisible.value = !learning.value.guideFinished
  } catch {
    learningState.value = 'error'
  }
}

function go(path: string): void {
  router.push(path)
}

function openStage(stage: HotStage): void {
  router.push({ path: '/questions', query: { subjectId: stage.subjectId, stageId: stage.stageId } })
}

function onPlaceholderLink(): void {
  ElMessage.info('该入口为占位链接，本期暂未开放')
}

/** 引导完成或跳过：先落库（结论 71），再按选择跳转 */
async function finishGuideAndGo(target: string): Promise<void> {
  guideVisible.value = false
  try {
    await finishGuide()
  } catch {
    ElMessage.error('引导状态保存失败，下次进入首页会再次提示')
  }
  if (target) router.push(target)
}

onMounted(() => {
  loadPlatformStats()
  loadHotStages()
  // 个人学习数据需登录（游客边界，需求 9.6）
  if (userStore.loggedIn()) loadLearningOverview()
})
</script>

<style scoped>
/* ===== Hero 首屏 ===== */
.hero {
  position: relative;
  overflow: hidden;
  background: linear-gradient(135deg, #0c8f7f 0%, #14b8a6 50%, #2dd4bf 100%);
  border-radius: 18px;
  padding: 34px 38px;
  color: #fff;
}
.hero::after,
.hero::before {
  content: '';
  position: absolute;
  border-radius: 50%;
  background: rgba(94, 234, 212, 0.25);
  pointer-events: none;
}
.hero::after {
  width: 190px;
  height: 190px;
  right: -50px;
  top: -56px;
}
.hero::before {
  width: 160px;
  height: 160px;
  right: 60px;
  bottom: -80px;
  background: rgba(255, 255, 255, 0.12);
}
.hero > * {
  position: relative;
}
.hero-title {
  font-size: 28px;
  letter-spacing: 1px;
}
.hero-sub {
  opacity: 0.85;
  font-size: 13.5px;
  margin-top: 8px;
}
.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 18px;
}
.hero-stats {
  display: flex;
  flex-wrap: wrap;
  gap: 18px 46px;
  margin-top: 26px;
}
.hero-stat-value {
  font-size: 26px;
  font-weight: 700;
  display: block;
  font-variant-numeric: tabular-nums;
}
.hero-stat-label {
  font-size: 12px;
  opacity: 0.8;
}
.hero-retry {
  margin-top: 14px;
  padding: 5px 12px;
  border-radius: 8px;
  border: 1px solid rgba(255, 255, 255, 0.4);
  background: rgba(255, 255, 255, 0.14);
  color: #fff;
  font-size: 12.5px;
}

/* ===== 入口卡片（快速开始 / 核心功能） ===== */
.quick-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
}
.quick-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  background: #fff;
  border: 1px solid var(--line);
  border-radius: 16px;
  padding: 22px 20px 18px;
  text-align: left;
  color: var(--text);
  transition: 0.15s;
  position: relative;
  overflow: hidden;
}
.quick-card:hover {
  border-color: var(--primary);
  box-shadow: var(--shadow-hover);
  transform: translateY(-3px);
}
.quick-icon {
  width: 50px;
  height: 50px;
  border-radius: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 16px;
}
.tone-primary {
  background: var(--primary-soft);
  color: var(--primary);
}
.tone-sky {
  background: var(--accent-soft);
  color: #0284c7;
}
.tone-amber {
  background: #fff6e0;
  color: #d98a06;
}
.tone-coral {
  background: #fff0ea;
  color: #e2653c;
}
.quick-title {
  font-weight: 700;
  font-size: 16px;
}
.quick-desc {
  font-size: 12.5px;
  color: var(--muted);
  margin-top: 7px;
  line-height: 1.6;
}
.quick-arrow {
  position: absolute;
  right: 18px;
  top: 24px;
  color: #c2c9d8;
  opacity: 0;
  transition: 0.15s;
}
.quick-card:hover .quick-arrow {
  opacity: 1;
  color: var(--primary);
  transform: translateX(3px);
}

/* ===== 学习统计 + 近 7 天 ===== */
.home-two {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr);
  gap: 16px;
  margin-top: 28px;
}
.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 9px;
  min-height: 88px;
}
.stat-item {
  background: #f3faf8;
  border-radius: 10px;
  padding: 10px;
}
.stat-item b {
  font-size: 17px;
  display: block;
}
.stat-item span {
  font-size: 11px;
  color: var(--muted);
}
.stats-note {
  margin: 10px 0;
}
.guest-tip {
  min-height: 132px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: var(--muted);
  font-size: 13.5px;
}

/* ===== 热门阶段 ===== */
.stage-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 16px;
}
.hot-card {
  background: #fff;
  border: 1px solid var(--line);
  border-radius: 16px;
  padding: 22px;
  text-align: left;
  color: var(--text);
  transition: 0.15s;
  position: relative;
}
.hot-card:hover {
  border-color: var(--primary);
  box-shadow: var(--shadow-hover);
  transform: translateY(-3px);
}
.hot-title {
  display: block;
  font-weight: 700;
  font-size: 15.5px;
  line-height: 1.5;
  padding-right: 26px;
}
.hot-meta {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 14px;
  font-size: 12px;
}
.hot-arrow {
  position: absolute;
  right: 18px;
  top: 22px;
  color: #c2c9d8;
  transition: 0.15s;
}
.hot-card:hover .hot-arrow {
  color: var(--primary);
  transform: translateX(3px);
}

/* ===== AI 面试介绍 ===== */
.iv-intro {
  margin-top: 28px;
  background: linear-gradient(150deg, #0f766e 0%, #134e4a 100%);
  color: #ecfdf5;
  border-radius: 18px;
  padding: 26px 28px;
  display: flex;
  align-items: stretch;
  gap: 24px;
}
/* 深青底上主色按钮与背景同色，改用白底保证辨识 */
.iv-intro :deep(.btn.primary) {
  background: #fff;
  border-color: #fff;
  color: var(--primary-deep);
}
.iv-intro :deep(.btn.primary:hover) {
  background: var(--primary-soft);
  border-color: var(--primary-soft);
  color: var(--primary-deep);
}
.iv-intro-left {
  flex: 1.1;
  min-width: 0;
}
.iv-intro h3 {
  font-size: 18px;
  margin-bottom: 12px;
}
.sell-list {
  list-style: none;
  margin-bottom: 16px;
}
.sell-list li {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 13.5px;
  padding: 5px 0;
  color: rgba(236, 253, 245, 0.85);
}
.sell-list .el-icon {
  color: #5eead4;
  flex-shrink: 0;
}
.iv-demo {
  flex: 1;
  min-width: 0;
  background: rgba(255, 255, 255, 0.07);
  border: 1px solid rgba(255, 255, 255, 0.14);
  border-radius: 14px;
  padding: 16px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 10px;
}
.demo-bubble {
  border-radius: 12px;
  padding: 10px 13px;
  font-size: 13px;
  line-height: 1.6;
  max-width: 92%;
}
.demo-bubble.ai {
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.14);
  align-self: flex-start;
}
.demo-bubble.me {
  background: linear-gradient(135deg, #2dd4bf, #14b8a6);
  align-self: flex-end;
}

/* ===== 页脚 ===== */
.site-footer {
  margin-top: 26px;
  background: #fff;
  border-radius: 14px;
  padding: 24px 30px 16px;
  display: flex;
  flex-wrap: wrap;
  gap: 24px 60px;
}
.footer-col {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 7px;
  font-size: 13px;
}
.footer-col b {
  font-size: 13.5px;
  margin-bottom: 4px;
}
.footer-link {
  border: none;
  background: none;
  padding: 0;
  color: var(--muted);
  font-size: 13px;
}
.footer-link:hover,
.footer-col a:hover {
  color: var(--primary);
}
.footer-copy {
  width: 100%;
  border-top: 1px solid var(--line);
  margin-top: 8px;
  padding-top: 14px;
  font-size: 12px;
  color: #a3abb9;
}
.footer-copy a {
  color: var(--primary);
}

/* ===== 平板 ===== */
@media (max-width: 1100px) {
  .quick-grid,
  .stage-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .home-two {
    grid-template-columns: minmax(0, 1fr);
  }
  .iv-intro {
    flex-direction: column;
  }
}

/* ===== 手机 ===== */
@media (max-width: 760px) {
  .hero {
    padding: 24px 22px 20px;
    border-radius: 20px;
  }
  .hero-title {
    font-size: 22px;
  }
  .hero-stats {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }
  .hero-stat {
    background: rgba(255, 255, 255, 0.15);
    border: 1px solid rgba(255, 255, 255, 0.2);
    border-radius: 12px;
    padding: 10px 6px;
    text-align: center;
  }
  .hero-stat-value {
    font-size: 18px;
  }
  .sec-title {
    margin: 22px 2px 12px;
  }
  .quick-grid {
    gap: 12px;
  }
  .quick-card {
    padding: 14px;
    border-radius: 14px;
  }
  .quick-icon {
    width: 38px;
    height: 38px;
    border-radius: 10px;
    margin-bottom: 8px;
  }
  .quick-title {
    font-size: 14px;
  }
  .quick-desc {
    font-size: 11.5px;
    margin-top: 2px;
  }
  .quick-arrow {
    display: none;
  }
  .stage-grid {
    grid-template-columns: minmax(0, 1fr);
  }
  .site-footer {
    gap: 20px 32px;
    padding: 20px 20px 14px;
  }
}
</style>
