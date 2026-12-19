<template>
  <div class="auth-page">
    <RouterLink to="/" class="back-home">
      <el-icon :size="15"><ArrowLeft /></el-icon>
      <span>返回首页</span>
    </RouterLink>

    <div class="auth-shell">
      <!-- 品牌面板：薄荷渐变 + 圆润光斑，品牌名/Logo/描述来自系统设置（P-H04） -->
      <section class="brand-panel">
        <span class="blob blob-a" aria-hidden="true"></span>
        <span class="blob blob-b" aria-hidden="true"></span>
        <span class="blob blob-c" aria-hidden="true"></span>

        <div class="brand-top">
          <img v-if="siteStore.logoUrl" :src="siteStore.logoUrl" class="brand-logo img" alt="平台 Logo" />
          <span v-else class="brand-logo">{{ brandMark }}</span>
          <div class="brand-text">
            <b>{{ siteStore.siteName }}</b>
            <span>轻松学习 · 愉悦成长</span>
          </div>
        </div>

        <div class="brand-body">
          <h1>把每一次练习<br />都变成看得见的进步</h1>
          <p class="brand-desc">{{ siteStore.siteDescription || DEFAULT_SITE_DESC }}</p>
          <ul class="brand-points">
            <li><el-icon :size="17"><Guide /></el-icon><span>系统化学习路线，按阶段稳步进阶</span></li>
            <li><el-icon :size="17"><EditPen /></el-icon><span>分阶段刷题与错题本，查漏补缺</span></li>
            <li><el-icon :size="17"><ChatDotRound /></el-icon><span>AI 模拟面试，实时生成多维评估报告</span></li>
          </ul>
        </div>

        <div class="brand-foot">© {{ year }} {{ siteStore.siteName }}</div>
      </section>

      <!-- 表单面板 -->
      <section class="form-panel">
        <div class="form-inner">
          <header class="form-head">
            <h2>{{ title }}</h2>
            <p v-if="subtitle" class="sub">{{ subtitle }}</p>
          </header>
          <slot />
          <footer v-if="$slots.footer" class="form-foot">
            <slot name="footer" />
          </footer>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { ArrowLeft, ChatDotRound, EditPen, Guide } from '@element-plus/icons-vue'
import { useSiteStore, DEFAULT_SITE_DESC } from '@/store/site'

defineProps<{
  title: string
  subtitle?: string
}>()

const siteStore = useSiteStore()
const brandMark = computed(() => siteStore.siteName.slice(0, 1) || '轻')
const year = new Date().getFullYear()
</script>

<style scoped>
.auth-page {
  position: relative;
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 32px 20px;
  background:
    radial-gradient(520px 360px at 12% 10%, rgba(45, 212, 191, 0.18), transparent 70%),
    radial-gradient(480px 340px at 92% 88%, rgba(34, 211, 238, 0.16), transparent 70%),
    linear-gradient(160deg, #e4f9f3 0%, #eaf8f8 45%, #e6f4fc 100%);
}

.back-home {
  position: absolute;
  top: 20px;
  left: 24px;
  z-index: 5;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 7px 12px;
  border-radius: 999px;
  font-size: 13px;
  color: var(--primary-deep);
  background: rgba(255, 255, 255, 0.72);
  border: 1px solid rgba(20, 184, 166, 0.18);
  backdrop-filter: blur(6px);
  transition: 0.15s;
}
.back-home:hover {
  background: #fff;
  box-shadow: 0 6px 16px rgba(20, 184, 166, 0.16);
}

.auth-shell {
  width: min(980px, 100%);
  min-height: 600px;
  display: grid;
  grid-template-columns: 1.02fr 1fr;
  background: #fff;
  border-radius: 28px;
  overflow: hidden;
  box-shadow: 0 30px 78px rgba(12, 100, 90, 0.2), 0 2px 8px rgba(15, 118, 110, 0.06);
}

/* ===== 品牌面板 ===== */
.brand-panel {
  position: relative;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  padding: 34px 34px 26px;
  color: #fff;
  background: linear-gradient(155deg, #0a7c72 0%, #14b8a6 48%, #2dd4bf 78%, #22d3ee 100%);
}
.blob {
  position: absolute;
  border-radius: 50%;
  pointer-events: none;
}
.blob-a {
  width: 260px;
  height: 260px;
  right: -90px;
  top: -80px;
  background: radial-gradient(circle at 30% 30%, rgba(255, 255, 255, 0.28), rgba(255, 255, 255, 0.04) 70%);
}
.blob-b {
  width: 190px;
  height: 190px;
  left: -70px;
  bottom: 90px;
  background: radial-gradient(circle at 40% 40%, rgba(34, 211, 238, 0.4), rgba(34, 211, 238, 0.02) 72%);
}
.blob-c {
  width: 110px;
  height: 110px;
  right: 34px;
  bottom: -34px;
  background: rgba(255, 255, 255, 0.12);
  border: 1px solid rgba(255, 255, 255, 0.18);
}

.brand-top {
  position: relative;
  display: flex;
  align-items: center;
  gap: 11px;
}
.brand-logo {
  width: 42px;
  height: 42px;
  border-radius: 13px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 18px;
  font-weight: 800;
  flex-shrink: 0;
  color: var(--primary-deep);
  background: #fff;
  box-shadow: 0 6px 16px rgba(6, 78, 70, 0.18);
}
.brand-logo.img {
  object-fit: cover;
  padding: 0;
  background: #fff;
}
.brand-text {
  display: flex;
  flex-direction: column;
  line-height: 1.3;
}
.brand-text b {
  font-size: 17px;
  font-weight: 800;
  letter-spacing: 0.3px;
}
.brand-text span {
  font-size: 12px;
  opacity: 0.82;
}

.brand-body {
  position: relative;
  margin: auto 0;
  padding: 28px 0;
}
.brand-body h1 {
  font-size: 29px;
  line-height: 1.35;
  font-weight: 800;
  letter-spacing: 0.5px;
}
.brand-desc {
  margin-top: 14px;
  font-size: 13.5px;
  line-height: 1.7;
  opacity: 0.9;
  display: -webkit-box;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.brand-points {
  list-style: none;
  margin-top: 24px;
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.brand-points li {
  display: flex;
  align-items: center;
  gap: 9px;
  font-size: 13.5px;
}
.brand-points .el-icon {
  width: 28px;
  height: 28px;
  border-radius: 9px;
  background: rgba(255, 255, 255, 0.18);
  border: 1px solid rgba(255, 255, 255, 0.22);
  flex-shrink: 0;
}
.brand-foot {
  position: relative;
  font-size: 12px;
  opacity: 0.72;
}

/* ===== 表单面板 ===== */
.form-panel {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 38px 44px;
  background: #fff;
}
.form-inner {
  width: 100%;
  max-width: 360px;
}
.form-head h2 {
  font-size: 24px;
  font-weight: 800;
  color: var(--text);
  letter-spacing: 0.3px;
}
.form-head .sub {
  margin-top: 6px;
  font-size: 13.5px;
  color: var(--muted);
}
.form-head {
  margin-bottom: 18px;
}
.form-foot {
  margin-top: 18px;
  text-align: center;
  font-size: 13.5px;
  color: var(--muted);
}
.form-foot :deep(a),
.form-foot :deep(button.link) {
  color: var(--primary-deep);
  font-weight: 600;
  background: none;
  border: none;
  padding: 0;
  font-size: inherit;
}
.form-foot :deep(a:hover),
.form-foot :deep(button.link:hover) {
  text-decoration: underline;
}

/* 表单内统一控件：胶囊圆角输入、薄荷主按钮 */
.form-inner :deep(.el-form-item) {
  margin-bottom: 18px;
}
.form-inner :deep(.el-form-item__label) {
  font-size: 13px;
  color: #41524e;
  font-weight: 600;
  padding-bottom: 4px;
  line-height: 1.4;
}
.form-inner :deep(.el-input__wrapper) {
  border-radius: 11px;
  padding: 3px 13px;
  min-height: 42px;
  background: #f6fbf9;
  box-shadow: 0 0 0 1px #dcebe6 inset;
  transition: 0.15s;
}
.form-inner :deep(.el-input__wrapper:hover) {
  box-shadow: 0 0 0 1px #9fe0d6 inset;
}
.form-inner :deep(.el-input__wrapper.is-focus) {
  background: #fff;
  box-shadow: 0 0 0 1.5px var(--primary) inset, 0 0 0 3px rgba(20, 184, 166, 0.12);
}
.form-inner :deep(.el-input__inner) {
  font-size: 14px;
  color: var(--text);
}
.form-inner :deep(.el-button.submit) {
  width: 100%;
  height: 44px;
  border-radius: 12px;
  font-size: 15px;
  font-weight: 700;
  letter-spacing: 1px;
  border: none;
  background: linear-gradient(135deg, #14b8a6, #2dd4bf);
  box-shadow: 0 10px 22px rgba(20, 184, 166, 0.28);
  transition: 0.18s;
}
.form-inner :deep(.el-button.submit:hover) {
  background: linear-gradient(135deg, #0d9488, #14b8a6);
  transform: translateY(-1px);
  box-shadow: 0 12px 26px rgba(13, 148, 136, 0.3);
}
.form-inner :deep(.el-button.submit:active) {
  transform: translateY(0);
}

@media (max-width: 860px) {
  .auth-page {
    padding: 64px 14px 28px;
    align-items: flex-start;
  }
  .back-home {
    top: 14px;
    left: 14px;
  }
  .auth-shell {
    grid-template-columns: 1fr;
    min-height: 0;
    border-radius: 22px;
  }
  .brand-panel {
    padding: 22px 22px 20px;
  }
  .brand-body {
    padding: 18px 0 4px;
    margin: 0;
  }
  .brand-body h1 {
    font-size: 21px;
  }
  .brand-desc,
  .brand-points,
  .brand-foot {
    display: none;
  }
  .form-panel {
    padding: 26px 22px 30px;
  }
  .form-inner {
    max-width: none;
  }
  .form-head h2 {
    font-size: 21px;
  }
}
</style>