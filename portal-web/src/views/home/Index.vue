<template>
  <div class="home">
    <!-- Hero 首屏：全宽薄荷渐变 + 大标题 + 玻璃统计（P-H01，数字递增动画） -->
    <section class="hero">
      <span class="hero-glow g1" aria-hidden="true"></span>
      <span class="hero-glow g2" aria-hidden="true"></span>
      <span class="hero-ring r1" aria-hidden="true"></span>
      <span class="hero-ring r2" aria-hidden="true"></span>

      <!-- 桌面端漂浮装饰图标（增加活力感，移动端隐藏） -->
      <span class="float-chip c1" aria-hidden="true"><el-icon :size="22"><Reading /></el-icon></span>
      <span class="float-chip c2" aria-hidden="true"><el-icon :size="22"><ChatDotRound /></el-icon></span>
      <span class="float-chip c3" aria-hidden="true"><el-icon :size="22"><Guide /></el-icon></span>

      <div class="hero-inner">
        <span class="hero-eyebrow">
          <i class="dot"></i>{{ siteStore.siteName }} · 一站式智能学习平台
        </span>
        <h1 class="hero-title">轻松学习，<span>愉悦成长</span></h1>
        <p class="hero-sub">{{ heroSubtitle }}</p>
        <div class="hero-actions">
          <button class="hero-cta solid" type="button" @click="go('/questions')">
            海量题库
            <el-icon :size="16"><ArrowRight /></el-icon>
          </button>
          <button class="hero-cta outline" type="button" @click="go('/interview')">开始 AI 面试</button>
          <button class="hero-cta text" type="button" @click="go('/routes')">了解学习路线 →</button>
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
      </div>
    </section>

    <!-- 悬浮「快速开始」白色卡片（压在渐变 Hero 上，参考图同款层次） -->
    <section class="float-wrap">
      <div class="float-card">
        <div class="float-head">
          <div>
            <h2>快速开始</h2>
            <p>选一个入口，马上开始今天的学习</p>
          </div>
          <span class="float-badge">3 步开启轻悦学习</span>
        </div>
        <div class="quick-grid">
          <button
            v-for="card in quickStartCards"
            :key="card.title"
            class="quick-card"
            type="button"
            @click="go(card.path)"
          >
            <span class="quick-icon" :class="`tone-${card.tone}`">
              <el-icon :size="24"><component :is="card.icon" /></el-icon>
            </span>
            <span class="quick-text">
              <span class="quick-title">{{ card.title }}</span>
              <span class="quick-desc">{{ card.desc }}</span>
            </span>
            <span class="quick-arrow">
              <el-icon :size="15"><ArrowRight /></el-icon>
            </span>
          </button>
        </div>
      </div>
    </section>

    <div class="home-body">
      <!-- 核心功能 -->
      <section class="block">
        <div class="block-head">
          <span class="eyebrow">核心功能</span>
          <h2>学、练、测、补，一站式闭环</h2>
        </div>
        <div class="feature-grid">
          <button
            v-for="card in coreCards"
            :key="card.title"
            class="feature-card"
            type="button"
            @click="go(card.path)"
          >
            <span class="feature-icon" :class="`tone-${card.tone}`">
              <el-icon :size="26"><component :is="card.icon" /></el-icon>
            </span>
            <span class="feature-title">{{ card.title }}</span>
            <span class="feature-desc">{{ card.desc }}</span>
            <span class="feature-more">立即体验 <el-icon :size="13"><ArrowRight /></el-icon></span>
          </button>
        </div>
      </section>

      <!-- 学习统计 + 近 7 天练习（P-H03，需登录） -->
      <section class="block">
        <div class="block-head">
          <span class="eyebrow">学习数据</span>
          <h2>每一次进步，都看得见</h2>
        </div>
        <div class="home-two">
          <section class="card stat-panel">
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
          <section class="card chart-panel">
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
      </section>

      <!-- 热门阶段（P-H02，公开） -->
      <section class="block">
        <div class="block-head">
          <span class="eyebrow">热门阶段</span>
          <h2>从最热门的阶段开始刷题</h2>
        </div>
        <div v-if="hotState !== 'ready'" class="card">
          <InlineState :state="hotState" @retry="loadHotStages" />
        </div>
        <div v-else-if="!hotStages.length" class="card">
          <InlineState state="empty" text="暂无已上架题目的阶段" />
        </div>
        <div v-else class="stage-grid">
          <button v-for="stage in hotStages" :key="stage.stageId" class="hot-card" type="button" @click="openStage(stage)">
            <span class="hot-badge">{{ stage.questionCount }} 题</span>
            <span class="hot-title">{{ stage.subjectName }} · {{ stage.stageName }}</span>
            <span class="hot-meta">
              <span class="tag primary">{{ stage.questionCount }} 道已上架题目</span>
              <span class="muted">点击进入练习</span>
            </span>
            <span class="hot-arrow"><el-icon :size="16"><ArrowRight /></el-icon></span>
          </button>
        </div>
      </section>

      <!-- AI 面试介绍 -->
      <section class="iv-intro">
        <span class="iv-glow" aria-hidden="true"></span>
        <div class="iv-intro-left">
          <span class="iv-eyebrow">AI 模拟面试</span>
          <h3>像真实面试一样练习，<br />像拿到报告一样心里有数</h3>
          <ul class="sell-list">
            <li v-for="point in interviewPoints" :key="point">
              <span class="sell-check"><el-icon :size="12"><Check /></el-icon></span>
              <span>{{ point }}</span>
            </li>
          </ul>
          <button class="iv-btn" type="button" @click="go('/interview')">
            立即体验 <el-icon :size="15"><ArrowRight /></el-icon>
          </button>
        </div>
        <div class="iv-demo">
          <div class="iv-demo-head">
            <span class="demo-dot"></span><span class="demo-dot"></span><span class="demo-dot"></span>
            <span class="demo-title">AI 面试官 · 在线</span>
          </div>
          <p class="demo-bubble ai">你好，我是 AI 面试官。请介绍一下你最有参与感的项目。</p>
          <p class="demo-bubble me">我负责订单模块，最大的困难是超卖问题……</p>
          <p class="demo-bubble ai">回答不错。追问一下：如果让你重构它，你会优先改哪一块？</p>
        </div>
      </section>

      <!-- 页脚 -->
      <footer class="site-footer">
        <div class="footer-top">
          <div class="footer-brand">
            <img v-if="siteStore.logoUrl" :src="siteStore.logoUrl" class="footer-logo" alt="平台 Logo" />
            <span v-else class="footer-logo fallback">{{ siteStore.siteName.slice(0, 1) || '轻' }}</span>
            <div>
              <b>{{ siteStore.siteName }}</b>
              <p>{{ siteStore.siteDescription || DEFAULT_SITE_DESC }}</p>
            </div>
          </div>
          <div class="footer-cols">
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
          </div>
        </div>
        <p class="footer-copy">
          © {{ currentYear }} {{ siteStore.siteName }} · 机构自用学员平台 ·
          <a :href="adminUrl" target="_blank" rel="noopener noreferrer">管理后台</a>
        </p>
      </footer>
    </div>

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
import { DEFAULT_SITE_DESC, useSiteStore } from '@/store/site'
import type { HotStage, LearningOverview, PlatformStats } from '@/types/api'

type LoadState = 'loading' | 'error' | 'ready'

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
// 首屏标题 / 描述 / 页脚品牌均来自管理端系统设置（P-H04），描述为空时用默认文案
const siteStore = useSiteStore()
const heroSubtitle = computed(() => siteStore.siteDescription || DEFAULT_SITE_DESC)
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
.home {
  width: 100%;
}

/* ===== Hero 首屏（全宽渐变，导航透明融入） ===== */
.hero {
  position: relative;
  overflow: hidden;
  margin-top: calc(-1 * var(--top-h));
  padding: calc(var(--top-h) + 54px) 24px 128px;
  color: #fff;
  background: linear-gradient(115deg, #0a7c72 0%, #0f9e92 24%, #14b8a6 48%, #2dd4bf 72%, #22d3ee 100%);
}
.hero-glow {
  position: absolute;
  border-radius: 50%;
  pointer-events: none;
  filter: blur(2px);
}
.hero-glow.g1 {
  width: 460px;
  height: 460px;
  right: -120px;
  top: -160px;
  background: radial-gradient(circle at 40% 40%, rgba(255, 255, 255, 0.34), rgba(255, 255, 255, 0.02) 70%);
}
.hero-glow.g2 {
  width: 380px;
  height: 380px;
  left: -140px;
  bottom: -140px;
  background: radial-gradient(circle at 45% 45%, rgba(34, 211, 238, 0.5), rgba(34, 211, 238, 0.02) 72%);
}
.hero-ring {
  position: absolute;
  border-radius: 50%;
  border: 1.5px solid rgba(255, 255, 255, 0.22);
  pointer-events: none;
}
.hero-ring.r1 {
  width: 280px;
  height: 280px;
  right: 8%;
  top: 46%;
}
.hero-ring.r2 {
  width: 520px;
  height: 520px;
  right: 1%;
  top: 28%;
  border-color: rgba(255, 255, 255, 0.12);
}
.float-chip {
  position: absolute;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 58px;
  height: 58px;
  border-radius: 18px;
  color: #fff;
  background: rgba(255, 255, 255, 0.16);
  border: 1px solid rgba(255, 255, 255, 0.3);
  backdrop-filter: blur(8px);
  box-shadow: 0 14px 30px rgba(6, 70, 63, 0.18);
  pointer-events: none;
  animation: floaty 5.2s ease-in-out infinite;
}
.float-chip.c1 {
  left: 7%;
  top: 34%;
  transform: rotate(-8deg);
}
.float-chip.c2 {
  right: 9%;
  bottom: 24%;
  animation-delay: 1.2s;
  transform: rotate(7deg);
}
.float-chip.c3 {
  left: 14%;
  bottom: 16%;
  width: 48px;
  height: 48px;
  border-radius: 15px;
  animation-delay: 2.1s;
  transform: rotate(5deg);
}
@keyframes floaty {
  0%,
  100% {
    margin-top: 0;
  }
  50% {
    margin-top: -10px;
  }
}
.hero-inner {
  position: relative;
  z-index: 1;
  max-width: 920px;
  margin: 0 auto;
  text-align: center;
}
.hero-eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 7px 16px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.16);
  border: 1px solid rgba(255, 255, 255, 0.32);
  backdrop-filter: blur(8px);
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.3px;
}
.hero-eyebrow .dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: #a7f3e4;
  box-shadow: 0 0 0 4px rgba(167, 243, 228, 0.25);
}
.hero-title {
  margin-top: 22px;
  font-size: 54px;
  line-height: 1.2;
  font-weight: 800;
  letter-spacing: 1.5px;
  text-shadow: 0 8px 30px rgba(4, 60, 54, 0.18);
}
.hero-title span {
  color: #d9fff7;
  text-decoration: underline;
  text-decoration-color: rgba(255, 255, 255, 0.35);
  text-underline-offset: 10px;
  text-decoration-thickness: 5px;
}
.hero-sub {
  margin: 20px auto 0;
  max-width: 700px;
  font-size: 15.5px;
  line-height: 1.75;
  color: rgba(255, 255, 255, 0.9);
  /* 后台「平台描述」为多行长文本，首屏最多展示两行，避免撑高 Hero */
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.hero-actions {
  display: flex;
  align-items: center;
  justify-content: center;
  flex-wrap: wrap;
  gap: 14px;
  margin-top: 30px;
}
.hero-cta {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 50px;
  padding: 0 30px;
  border-radius: 999px;
  font-size: 15.5px;
  font-weight: 700;
  letter-spacing: 0.4px;
  transition: 0.2s;
}
.hero-cta.solid {
  border: none;
  background: #fff;
  color: var(--primary-deep);
  box-shadow: 0 14px 30px rgba(4, 60, 54, 0.22);
}
.hero-cta.solid:hover {
  transform: translateY(-2px);
  box-shadow: 0 18px 36px rgba(4, 60, 54, 0.28);
}
.hero-cta.outline {
  border: 1.5px solid rgba(255, 255, 255, 0.65);
  background: rgba(255, 255, 255, 0.12);
  color: #fff;
  backdrop-filter: blur(8px);
}
.hero-cta.outline:hover {
  background: rgba(255, 255, 255, 0.24);
  border-color: #fff;
  transform: translateY(-2px);
}
.hero-cta.text {
  height: auto;
  padding: 8px 10px;
  background: none;
  border: none;
  color: rgba(255, 255, 255, 0.92);
  font-size: 14.5px;
  font-weight: 600;
}
.hero-cta.text:hover {
  color: #fff;
  text-decoration: underline;
  text-underline-offset: 4px;
}
.hero-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  max-width: 820px;
  margin: 42px auto 0;
  padding: 20px 8px;
  border-radius: 24px;
  background: rgba(255, 255, 255, 0.14);
  border: 1px solid rgba(255, 255, 255, 0.28);
  backdrop-filter: blur(12px);
}
.hero-stat {
  padding: 0 12px;
  position: relative;
}
.hero-stat:not(:last-child)::after {
  content: '';
  position: absolute;
  right: 0;
  top: 15%;
  bottom: 15%;
  width: 1px;
  background: rgba(255, 255, 255, 0.24);
}
.hero-stat-value {
  display: block;
  font-size: 30px;
  font-weight: 800;
  line-height: 1.25;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.5px;
}
.hero-stat-label {
  font-size: 12.5px;
  opacity: 0.86;
}
.hero-retry {
  margin-top: 16px;
  padding: 6px 14px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.45);
  background: rgba(255, 255, 255, 0.16);
  color: #fff;
  font-size: 12.5px;
}
.hero-retry:hover {
  background: rgba(255, 255, 255, 0.26);
}

/* ===== 悬浮快速开始卡片 ===== */
.float-wrap {
  position: relative;
  z-index: 2;
  max-width: 1160px;
  margin: -76px auto 0;
  padding: 0 24px;
}
.float-card {
  background: #fff;
  border-radius: 28px;
  padding: 26px 28px 28px;
  box-shadow: var(--shadow-float);
  border: 1px solid rgba(226, 240, 235, 0.8);
}
.float-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 18px;
}
.float-head h2 {
  font-size: 21px;
  font-weight: 800;
  letter-spacing: 0.2px;
}
.float-head p {
  margin-top: 4px;
  font-size: 13.5px;
  color: var(--muted);
}
.float-badge {
  flex-shrink: 0;
  padding: 6px 14px;
  border-radius: 999px;
  font-size: 12.5px;
  font-weight: 700;
  color: var(--primary-deep);
  background: var(--grad-soft);
}
.quick-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}
.quick-card {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 14px;
  padding: 20px 18px;
  border-radius: 20px;
  border: 1px solid #e8f2ee;
  background: #f8fcfa;
  text-align: left;
  color: var(--text);
  transition: 0.18s;
}
.quick-card:hover {
  background: #fff;
  border-color: rgba(20, 184, 166, 0.45);
  box-shadow: 0 14px 30px rgba(20, 184, 166, 0.14);
  transform: translateY(-4px);
}
.quick-icon {
  width: 52px;
  height: 52px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  flex-shrink: 0;
  box-shadow: 0 8px 18px rgba(15, 80, 72, 0.16);
}
.tone-primary {
  background: linear-gradient(135deg, #14b8a6, #2dd4bf);
}
.tone-sky {
  background: linear-gradient(135deg, #0ea5e9, #38bdf8);
}
.tone-amber {
  background: linear-gradient(135deg, #f59e0b, #fbbf24);
}
.tone-coral {
  background: linear-gradient(135deg, #fb7185, #fb923c);
}
.quick-text {
  display: flex;
  flex-direction: column;
  gap: 4px;
  padding-right: 22px;
}
.quick-title {
  font-size: 16px;
  font-weight: 700;
}
.quick-desc {
  font-size: 12.5px;
  color: var(--muted);
  line-height: 1.55;
}
.quick-arrow {
  position: absolute;
  right: 16px;
  bottom: 20px;
  width: 28px;
  height: 28px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #fff;
  color: var(--primary);
  border: 1px solid #dcefe9;
  opacity: 0;
  transform: translateX(-4px);
  transition: 0.18s;
}
.quick-card:hover .quick-arrow {
  opacity: 1;
  transform: translateX(0);
}

/* ===== 主体容器与区块标题 ===== */
.home-body {
  max-width: 1160px;
  margin: 0 auto;
  padding: 0 24px 44px;
}
.block {
  margin-top: 54px;
}
.block-head {
  text-align: center;
  margin-bottom: 26px;
}
.eyebrow {
  display: inline-block;
  padding: 5px 14px;
  border-radius: 999px;
  font-size: 12.5px;
  font-weight: 700;
  letter-spacing: 0.6px;
  color: var(--primary-deep);
  background: var(--primary-soft);
}
.block-head h2 {
  margin-top: 12px;
  font-size: 30px;
  font-weight: 800;
  letter-spacing: 0.4px;
  color: var(--text);
}

/* ===== 核心功能卡片 ===== */
.feature-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 18px;
}
.feature-card {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  background: #fff;
  border: 1px solid rgba(226, 240, 235, 0.9);
  border-radius: 24px;
  padding: 26px 22px 22px;
  text-align: left;
  color: var(--text);
  box-shadow: var(--shadow-card);
  transition: 0.2s;
}
.feature-card:hover {
  border-color: rgba(20, 184, 166, 0.45);
  box-shadow: var(--shadow-hover);
  transform: translateY(-5px);
}
.feature-icon {
  width: 56px;
  height: 56px;
  border-radius: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  margin-bottom: 18px;
  box-shadow: 0 10px 20px rgba(15, 80, 72, 0.15);
}
.feature-title {
  font-size: 17.5px;
  font-weight: 800;
}
.feature-desc {
  margin-top: 6px;
  font-size: 13px;
  color: var(--muted);
  line-height: 1.6;
}
.feature-more {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-top: 18px;
  font-size: 13px;
  font-weight: 700;
  color: var(--primary-deep);
  opacity: 0.85;
  transition: 0.18s;
}
.feature-card:hover .feature-more {
  opacity: 1;
  gap: 7px;
}

/* ===== 学习统计 + 近 7 天 ===== */
.home-two {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.4fr);
  gap: 18px;
}
.stat-panel,
.chart-panel {
  padding: 24px;
}
.stats-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  min-height: 96px;
}
.stat-item {
  background: var(--grad-soft);
  border-radius: 16px;
  padding: 14px 12px;
}
.stat-item b {
  font-size: 22px;
  display: block;
  font-weight: 800;
  color: var(--text);
  line-height: 1.3;
}
.stat-item span {
  font-size: 12px;
  color: var(--muted);
}
.stats-note {
  margin: 12px 0;
}
.guest-tip {
  min-height: 136px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  color: var(--muted);
  font-size: 13.5px;
  border-radius: 16px;
  background: #f7fcfa;
}

/* ===== 热门阶段 ===== */
.stage-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 18px;
}
.hot-card {
  position: relative;
  background: #fff;
  border: 1px solid rgba(226, 240, 235, 0.9);
  border-radius: 22px;
  padding: 24px 22px;
  text-align: left;
  color: var(--text);
  box-shadow: var(--shadow-card);
  transition: 0.2s;
}
.hot-card:hover {
  border-color: rgba(20, 184, 166, 0.5);
  box-shadow: var(--shadow-hover);
  transform: translateY(-4px);
}
.hot-badge {
  display: inline-flex;
  align-items: center;
  padding: 3px 10px;
  border-radius: 999px;
  background: var(--grad-soft);
  color: var(--primary-deep);
  font-size: 12px;
  font-weight: 700;
  margin-bottom: 12px;
}
.hot-title {
  display: block;
  font-weight: 800;
  font-size: 16px;
  line-height: 1.5;
  padding-right: 34px;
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
  top: 20px;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f2fbf8;
  color: var(--muted);
  transition: 0.18s;
}
.hot-card:hover .hot-arrow {
  background: linear-gradient(135deg, #14b8a6, #2dd4bf);
  color: #fff;
  transform: translateX(2px);
}

/* ===== AI 面试介绍 ===== */
.iv-intro {
  position: relative;
  overflow: hidden;
  margin-top: 54px;
  background: linear-gradient(135deg, #0b5f58 0%, #0f766e 46%, #0d9488 100%);
  color: #ecfdf5;
  border-radius: 30px;
  padding: 42px 44px;
  display: flex;
  align-items: center;
  gap: 38px;
  box-shadow: 0 24px 54px rgba(11, 95, 88, 0.28);
}
.iv-glow {
  position: absolute;
  width: 420px;
  height: 420px;
  right: -120px;
  top: -160px;
  border-radius: 50%;
  background: radial-gradient(circle at 40% 40%, rgba(45, 212, 191, 0.35), rgba(45, 212, 191, 0.02) 70%);
  pointer-events: none;
}
.iv-intro-left {
  position: relative;
  flex: 1.05;
  min-width: 0;
}
.iv-eyebrow {
  display: inline-block;
  padding: 5px 13px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.5px;
  background: rgba(255, 255, 255, 0.14);
  border: 1px solid rgba(255, 255, 255, 0.22);
  color: #99f6e4;
  margin-bottom: 14px;
}
.iv-intro h3 {
  font-size: 28px;
  line-height: 1.45;
  font-weight: 800;
  letter-spacing: 0.4px;
}
.sell-list {
  list-style: none;
  margin: 20px 0 26px;
  display: grid;
  gap: 10px;
}
.sell-list li {
  display: flex;
  align-items: center;
  gap: 9px;
  font-size: 14px;
  color: rgba(236, 253, 245, 0.9);
}
.sell-check {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: rgba(94, 234, 212, 0.22);
  color: #5eead4;
  flex-shrink: 0;
}
.iv-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 46px;
  padding: 0 26px;
  border-radius: 999px;
  border: none;
  background: #fff;
  color: var(--primary-deep);
  font-size: 15px;
  font-weight: 700;
  box-shadow: 0 12px 26px rgba(4, 40, 36, 0.24);
  transition: 0.18s;
}
.iv-btn:hover {
  transform: translateY(-2px);
  background: #ecfdf9;
  box-shadow: 0 16px 30px rgba(4, 40, 36, 0.3);
}
.iv-demo {
  position: relative;
  flex: 1;
  min-width: 0;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.16);
  border-radius: 22px;
  padding: 16px 18px 20px;
  display: flex;
  flex-direction: column;
  gap: 11px;
  backdrop-filter: blur(8px);
}
.iv-demo-head {
  display: flex;
  align-items: center;
  gap: 6px;
  padding-bottom: 10px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.12);
  margin-bottom: 2px;
}
.demo-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.32);
}
.demo-title {
  margin-left: 6px;
  font-size: 12px;
  color: rgba(236, 253, 245, 0.72);
  font-weight: 600;
}
.demo-bubble {
  border-radius: 16px;
  padding: 11px 14px;
  font-size: 13.5px;
  line-height: 1.65;
  max-width: 92%;
}
.demo-bubble.ai {
  background: rgba(255, 255, 255, 0.11);
  border: 1px solid rgba(255, 255, 255, 0.14);
  align-self: flex-start;
  border-top-left-radius: 6px;
}
.demo-bubble.me {
  background: linear-gradient(135deg, #2dd4bf, #14b8a6);
  align-self: flex-end;
  border-bottom-right-radius: 6px;
  box-shadow: 0 8px 18px rgba(4, 40, 36, 0.18);
}

/* ===== 页脚 ===== */
.site-footer {
  margin-top: 48px;
  background: #fff;
  border-radius: 28px;
  border: 1px solid rgba(226, 240, 235, 0.9);
  box-shadow: var(--shadow-card);
  padding: 32px 34px 18px;
}
.footer-top {
  display: flex;
  justify-content: space-between;
  gap: 32px;
  flex-wrap: wrap;
}
.footer-brand {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  max-width: 360px;
}
.footer-logo {
  width: 42px;
  height: 42px;
  border-radius: 13px;
  object-fit: cover;
  flex-shrink: 0;
  background: #fff;
  box-shadow: 0 4px 12px rgba(10, 60, 54, 0.12);
}
.footer-logo.fallback {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  font-weight: 800;
  color: #fff;
  background: linear-gradient(135deg, #14b8a6, #22d3ee);
}
.footer-brand b {
  font-size: 16px;
  font-weight: 800;
}
.footer-brand p {
  margin-top: 4px;
  font-size: 12.5px;
  color: var(--muted);
  line-height: 1.65;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.footer-cols {
  display: flex;
  gap: 56px;
  flex-wrap: wrap;
}
.footer-col {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 8px;
  font-size: 13px;
  color: var(--muted);
}
.footer-col b {
  font-size: 13.5px;
  color: var(--text);
  margin-bottom: 2px;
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
  color: var(--primary-deep);
}
.footer-copy {
  width: 100%;
  border-top: 1px solid var(--line);
  margin-top: 24px;
  padding-top: 14px;
  font-size: 12px;
  color: #96a8a3;
}
.footer-copy a {
  color: var(--primary-deep);
  font-weight: 600;
}

/* ===== 平板 ===== */
@media (max-width: 1100px) {
  .float-chip {
    display: none;
  }
  .quick-grid,
  .feature-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .stage-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .home-two {
    grid-template-columns: minmax(0, 1fr);
  }
  .iv-intro {
    flex-direction: column;
    align-items: stretch;
    padding: 34px 30px;
    gap: 26px;
  }
}

/* ===== 手机 ===== */
@media (max-width: 760px) {
  .hero {
    padding: calc(var(--top-h) + 34px) 18px 104px;
  }
  .hero-title {
    margin-top: 16px;
    font-size: 32px;
    letter-spacing: 0.6px;
  }
  .hero-title span {
    text-underline-offset: 6px;
    text-decoration-thickness: 3px;
  }
  .hero-sub {
    margin-top: 14px;
    font-size: 13.5px;
    -webkit-line-clamp: 3;
  }
  .hero-actions {
    margin-top: 22px;
    gap: 10px;
  }
  .hero-cta {
    height: 44px;
    padding: 0 22px;
    font-size: 14px;
  }
  .hero-cta.text {
    width: 100%;
    height: auto;
    padding: 4px;
  }
  .hero-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 14px 0;
    margin-top: 28px;
    padding: 16px 6px;
    border-radius: 20px;
  }
  .hero-stat:nth-child(2)::after {
    display: none;
  }
  .hero-stat-value {
    font-size: 22px;
  }
  .hero-stat-label {
    font-size: 11.5px;
  }

  .float-wrap {
    margin-top: -64px;
    padding: 0 14px;
  }
  .float-card {
    padding: 20px 16px 18px;
    border-radius: 24px;
  }
  .float-head {
    margin-bottom: 14px;
  }
  .float-head h2 {
    font-size: 18px;
  }
  .float-badge {
    display: none;
  }
  .quick-grid {
    gap: 10px;
  }
  .quick-card {
    padding: 15px 13px;
    gap: 10px;
    border-radius: 18px;
  }
  .quick-icon {
    width: 42px;
    height: 42px;
  }
  .quick-title {
    font-size: 14px;
  }
  .quick-desc {
    font-size: 11.5px;
  }
  .quick-arrow {
    display: none;
  }

  .home-body {
    padding: 0 14px 30px;
  }
  .block {
    margin-top: 38px;
  }
  .block-head {
    margin-bottom: 18px;
  }
  .block-head h2 {
    font-size: 22px;
  }
  .feature-grid {
    gap: 12px;
  }
  .feature-card {
    padding: 18px 14px 16px;
    border-radius: 20px;
  }
  .feature-icon {
    width: 46px;
    height: 46px;
    border-radius: 14px;
    margin-bottom: 12px;
  }
  .feature-title {
    font-size: 15px;
  }
  .feature-desc {
    font-size: 12px;
  }
  .feature-more {
    margin-top: 12px;
    font-size: 12px;
  }
  .stat-panel,
  .chart-panel {
    padding: 18px 16px;
  }
  .stat-item {
    padding: 12px 9px;
  }
  .stat-item b {
    font-size: 19px;
  }
  .stage-grid {
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
  }
  .hot-card {
    padding: 18px 16px;
    border-radius: 18px;
  }
  .iv-intro {
    margin-top: 38px;
    padding: 26px 20px;
    border-radius: 24px;
  }
  .iv-intro h3 {
    font-size: 21px;
  }
  .iv-demo {
    border-radius: 18px;
    padding: 14px;
  }
  .demo-bubble {
    font-size: 12.5px;
  }
  .site-footer {
    margin-top: 34px;
    padding: 24px 20px 14px;
    border-radius: 22px;
  }
  .footer-cols {
    gap: 26px 40px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .float-chip {
    animation: none;
  }
}
</style>