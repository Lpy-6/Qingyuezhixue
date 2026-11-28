<template>
  <div class="page">
    <!-- 统计卡（A-S01 / 原型 E9） -->
    <div class="stat-cards">
      <div class="stat-card">
        <div class="stat-value">{{ stats?.totalSubjects ?? '--' }}</div>
        <div class="stat-label">总学科数</div>
        <div class="stat-sub">9 个预置学科</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">{{ stats?.subjectsWithStages ?? '--' }}</div>
        <div class="stat-label">有阶段的学科</div>
        <div class="stat-sub">其余学科空态运行</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">{{ stats?.totalStages ?? '--' }}</div>
        <div class="stat-label">阶段总数</div>
        <div class="stat-sub">学科内严格有序</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">{{ stats?.totalQuestions ?? '--' }}</div>
        <div class="stat-label">题目总数</div>
        <div class="stat-sub">挂载在阶段下</div>
      </div>
    </div>

    <!-- 学科卡片网格（A-S02） -->
    <div class="grid-head">
      <h3>学科列表</h3>
      <el-button v-if="canAdd" type="primary" :icon="Plus" @click="openSubjectEdit(null)">新增学科</el-button>
    </div>
    <div v-loading="loading" class="subject-grid">
      <div v-for="subject in subjects" :key="subject.id" class="card subject-card">
        <div class="subject-head">
          <div class="sub-icon" :style="{ background: hexAlpha(subject.themeColor, 0.1), color: subject.themeColor }">
            {{ subject.icon }}
          </div>
          <div class="grow">
            <div class="row">
              <b>{{ subject.name }}</b>
              <el-tag size="small" effect="plain">排序 {{ subject.sortOrder }}</el-tag>
              <el-tag size="small" :type="subject.status === 1 ? 'success' : 'info'" effect="light">
                {{ subject.status === 1 ? '启用' : '停用' }}
              </el-tag>
            </div>
            <div class="muted small mt8">{{ subject.description }}</div>
          </div>
          <div class="row op-group">
            <template v-if="canEdit">
              <el-button size="small" :icon="ArrowUp" :disabled="subject.sortOrder === minSortOrder" circle @click="onSort(subject, 'up')" />
              <el-button size="small" :icon="ArrowDown" :disabled="subject.sortOrder === maxSortOrder" circle @click="onSort(subject, 'down')" />
              <el-button size="small" @click="openSubjectEdit(subject)">编辑</el-button>
            </template>
            <el-button v-if="canDelete" size="small" type="danger" plain @click="onDelete(subject)">删除</el-button>
          </div>
        </div>
        <div class="sub-stats">
          <span>课程 <b>{{ subject.courseCount }}</b></span>
          <span>路线 <b>{{ subject.routeCount }}</b></span>
          <span>题目 <b>{{ subject.questionCount }}</b></span>
        </div>
        <div class="sub-stages">
          <div v-for="stage in subject.stages" :key="stage.id" class="stage-row">
            <span class="stage-name">
              {{ stage.icon ? stage.icon + ' ' : '' }}{{ stage.name }}
              <span class="muted tiny">（{{ stage.questionCount }} 题）</span>
            </span>
            <span class="grow" />
            <el-switch
              :model-value="stage.status === 1"
              :disabled="!canEdit"
              size="small"
              @change="(value: string | number | boolean) => onStageToggle(subject, stage, Boolean(value))"
            />
            <template v-if="canEdit">
              <el-button size="small" :icon="ArrowUp" :disabled="stage.sortOrder === minStageSort(subject)" circle @click="onStageSort(subject, stage, 'up')" />
              <el-button size="small" :icon="ArrowDown" :disabled="stage.sortOrder === maxStageSort(subject)" circle @click="onStageSort(subject, stage, 'down')" />
              <el-button size="small" @click="openStageEdit(subject, stage)">编辑</el-button>
            </template>
            <el-button v-if="canDelete" size="small" type="danger" plain @click="onStageDelete(subject, stage)">删除</el-button>
          </div>
          <p v-if="subject.stages.length === 0" class="muted small">该学科暂无阶段</p>
          <el-button v-if="canAdd" size="small" class="mt8" :icon="Plus" @click="openStageEdit(subject, null)">添加阶段</el-button>
        </div>
      </div>
    </div>

    <!-- 新增 / 编辑学科（A-S03 / A-S04） -->
    <el-dialog v-model="subjectVisible" :title="subjectForm.id ? `编辑学科 · ${subjectForm.name}` : '新增学科'" width="480px">
      <el-form label-width="90px">
        <el-form-item label="名称" required>
          <el-input v-model="subjectForm.name" maxlength="50" placeholder="如 Java 后端开发" />
        </el-form-item>
        <el-form-item label="图标" required>
          <el-input v-model="subjectForm.icon" maxlength="8" placeholder="如 ☕" />
        </el-form-item>
        <el-form-item label="描述" required>
          <el-input v-model="subjectForm.description" type="textarea" :rows="2" maxlength="255" />
        </el-form-item>
        <el-form-item label="主题颜色">
          <div class="color-dots">
            <button
              v-for="color in COLOR_PALETTE"
              :key="color"
              type="button"
              class="color-dot"
              :class="{ on: subjectForm.themeColor === color }"
              :style="{ background: color }"
              @click="subjectForm.themeColor = color"
            />
          </div>
        </el-form-item>
        <el-form-item v-if="subjectForm.id" label="状态">
          <el-switch v-model="subjectForm.enabled" active-text="启用" inactive-text="停用" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="subjectVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submitSubject">保存</el-button>
      </template>
    </el-dialog>

    <!-- 新增 / 编辑阶段（A-S07 / A-S08） -->
    <el-dialog v-model="stageVisible" :title="stageForm.id ? `编辑阶段 · ${stageForm.name}` : `新增阶段 · ${stageSubject?.name ?? ''}`" width="440px">
      <el-form label-width="90px">
        <el-form-item label="阶段名称" required>
          <el-input v-model="stageForm.name" maxlength="50" />
        </el-form-item>
        <el-form-item label="图标">
          <el-input v-model="stageForm.icon" maxlength="8" placeholder="留空使用默认图标" />
        </el-form-item>
        <el-form-item v-if="stageForm.id" label="状态">
          <el-switch v-model="stageForm.enabled" active-text="启用" inactive-text="停用" />
        </el-form-item>
      </el-form>
      <p class="field-tip">阶段是题目与练习的唯一作用域；禁用只影响学员端可见性，不改历史作答。</p>
      <template #footer>
        <el-button @click="stageVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submitStage">保存</el-button>
      </template>
    </el-dialog>

    <!-- 30007 三态提示（A-S06：阻断响应 data 携带引用计数） -->
    <el-dialog v-model="referencesVisible" title="无法删除（30007）" width="420px">
      <div class="blocked-note">
        学科「{{ referenceName }}」存在关联内容，删除被阻断。删除前须无任何引用；建议改用「停用」隐藏入口。
      </div>
      <ul class="reference-list">
        <li v-for="(count, key) in references" :key="key">
          {{ REFERENCE_LABELS[key] ?? key }}：<b>{{ count }}</b>
        </li>
      </ul>
      <template #footer>
        <el-button type="primary" @click="referencesVisible = false">我知道了</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ArrowDown, ArrowUp, Plus } from '@element-plus/icons-vue'
import { useUserStore } from '@/store/user'
import {
  createStage,
  createSubject,
  deleteStage,
  deleteSubject,
  getSubjectStats,
  listSubjects,
  sortStage,
  sortSubject,
  updateStage,
  updateStageStatus,
  updateSubject,
} from '@/api/subject'
import type { StageItem, SubjectStats, SubjectView } from '@/types/api'

const userStore = useUserStore()
const canAdd = computed(() => userStore.hasPermission('subject:add'))
const canEdit = computed(() => userStore.hasPermission('subject:edit'))
const canDelete = computed(() => userStore.hasPermission('subject:delete'))

/** 预置色板（与原型一致） */
const COLOR_PALETTE = ['#4f7cff', '#7a5cff', '#e05656', '#0ea5a4', '#d97706', '#16a34a', '#ec4899', '#8b5cf6']
const DEFAULT_COLOR = COLOR_PALETTE[0]

const loading = ref(false)
const subjects = ref<SubjectView[]>([])
const stats = ref<SubjectStats | null>(null)

const minSortOrder = computed(() =>
  subjects.value.reduce((min, s) => Math.min(min, s.sortOrder), Number.MAX_SAFE_INTEGER),
)
const maxSortOrder = computed(() => subjects.value.reduce((max, s) => Math.max(max, s.sortOrder), 0))
function minStageSort(subject: SubjectView): number {
  return subject.stages.reduce((min, st) => Math.min(min, st.sortOrder), Number.MAX_SAFE_INTEGER)
}
function maxStageSort(subject: SubjectView): number {
  return subject.stages.reduce((max, st) => Math.max(max, st.sortOrder), 0)
}

onMounted(load)

async function load(): Promise<void> {
  loading.value = true
  try {
    subjects.value = await listSubjects()
  } catch (error) {
    handleError(error)
  } finally {
    loading.value = false
  }
  try {
    stats.value = await getSubjectStats()
  } catch {
    // 统计卡失败不影响主列表
  }
}

function hexAlpha(hex: string, alpha: number): string {
  const value = hex.replace('#', '')
  const r = parseInt(value.slice(0, 2), 16)
  const g = parseInt(value.slice(2, 4), 16)
  const b = parseInt(value.slice(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

// ===== 学科排序 / 删除 =====

async function onSort(subject: SubjectView, direction: 'up' | 'down'): Promise<void> {
  try {
    await sortSubject(subject.id, direction)
    await load()
  } catch (error) {
    handleError(error)
  }
}

async function onDelete(subject: SubjectView): Promise<void> {
  try {
    await ElMessageBox.confirm(
      `删除学科「${subject.name}」？下无阶段、题目、课程等关联内容时才可删除；否则请改用「停用」隐藏入口。`,
      '删除学科',
      { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' },
    )
  } catch {
    return
  }
  try {
    await deleteSubject(subject.id)
    ElMessage.success('已删除')
    await load()
  } catch (error) {
    // 30007：阻断响应 data 携带各类引用计数（三态提示，10.4）
    const err = error as { code?: number; data?: Record<string, number>; message?: string }
    if (err.code === 30007 && err.data) {
      showReferenceBlocked(subject.name, err.data)
    } else {
      handleError(error)
    }
  }
}

const referencesVisible = ref(false)
const referenceName = ref('')
const references = ref<Record<string, number>>({})
const REFERENCE_LABELS: Record<string, string> = {
  stageCount: '阶段',
  questionCount: '刷题题目',
  courseCount: '课程',
  routeCount: '学习路线',
  knowledgeNodeCount: '知识点节点',
  interviewQuestionCount: '面试题',
  templateCount: '面试模板',
  launchCount: '面试发起流水',
}

function showReferenceBlocked(name: string, data: Record<string, number>): void {
  referenceName.value = name
  references.value = Object.fromEntries(
    Object.entries(data).filter(([, count]) => count > 0),
  )
  referencesVisible.value = true
}

// ===== 学科新增 / 编辑 =====

const subjectVisible = ref(false)
const saving = ref(false)
const subjectForm = reactive<{
  id?: number
  name: string
  icon: string
  description: string
  themeColor: string
  enabled: boolean
  version?: number
}>({ name: '', icon: '', description: '', themeColor: DEFAULT_COLOR, enabled: true })

function openSubjectEdit(subject: SubjectView | null): void {
  subjectForm.id = subject?.id
  subjectForm.name = subject?.name ?? ''
  subjectForm.icon = subject?.icon ?? ''
  subjectForm.description = subject?.description ?? ''
  subjectForm.themeColor = subject?.themeColor ?? DEFAULT_COLOR
  subjectForm.enabled = subject ? subject.status === 1 : true
  subjectForm.version = subject?.version
  subjectVisible.value = true
}

async function submitSubject(): Promise<void> {
  if (!subjectForm.name.trim() || !subjectForm.icon.trim() || !subjectForm.description.trim()) {
    ElMessage.warning('名称、图标、描述均为必填')
    return
  }
  saving.value = true
  try {
    const payload = {
      name: subjectForm.name.trim(),
      icon: subjectForm.icon.trim(),
      description: subjectForm.description.trim(),
      themeColor: subjectForm.themeColor,
      status: subjectForm.enabled ? 1 : 0,
      version: subjectForm.version,
    }
    if (subjectForm.id) {
      await updateSubject(subjectForm.id, payload)
      ElMessage.success('已保存')
    } else {
      await createSubject(payload)
      ElMessage.success('已创建')
    }
    subjectVisible.value = false
    await load()
  } catch (error) {
    handleError(error)
  } finally {
    saving.value = false
  }
}

// ===== 阶段行内管理（A-S07~A-S11） =====

const stageVisible = ref(false)
const stageSubject = ref<SubjectView | null>(null)
const stageForm = reactive<{
  id?: number
  name: string
  icon: string
  enabled: boolean
  version?: number
}>({ name: '', icon: '', enabled: true })

function openStageEdit(subject: SubjectView, stage: StageItem | null): void {
  stageSubject.value = subject
  stageForm.id = stage?.id
  stageForm.name = stage?.name ?? ''
  stageForm.icon = stage?.icon ?? ''
  stageForm.enabled = stage ? stage.status === 1 : true
  stageForm.version = stage?.version
  stageVisible.value = true
}

async function submitStage(): Promise<void> {
  if (!stageSubject.value) return
  if (!stageForm.name.trim()) {
    ElMessage.warning('阶段名称不能为空')
    return
  }
  saving.value = true
  try {
    const payload = {
      name: stageForm.name.trim(),
      icon: stageForm.icon.trim() || undefined,
      status: stageForm.enabled ? 1 : 0,
      version: stageForm.version,
    }
    if (stageForm.id) {
      await updateStage(stageSubject.value.id, stageForm.id, payload)
      ElMessage.success('已保存')
    } else {
      await createStage(stageSubject.value.id, payload)
      ElMessage.success('已添加')
    }
    stageVisible.value = false
    await load()
  } catch (error) {
    handleError(error)
  } finally {
    saving.value = false
  }
}

async function onStageToggle(subject: SubjectView, stage: StageItem, enabled: boolean): Promise<void> {
  try {
    await updateStageStatus(subject.id, stage.id, enabled ? 1 : 0)
    ElMessage.success(enabled ? '已启用' : '已禁用（历史数据不受影响）')
  } catch (error) {
    handleError(error)
  }
  load()
}

async function onStageSort(subject: SubjectView, stage: StageItem, direction: 'up' | 'down'): Promise<void> {
  try {
    await sortStage(subject.id, stage.id, direction)
    await load()
  } catch (error) {
    handleError(error)
  }
}

async function onStageDelete(subject: SubjectView, stage: StageItem): Promise<void> {
  try {
    await ElMessageBox.confirm(
      `删除阶段「${stage.name}」？有关联题目时删除将被阻断，可改用「禁用」。`,
      '删除阶段',
      { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' },
    )
  } catch {
    return
  }
  try {
    await deleteStage(subject.id, stage.id)
    ElMessage.success('已删除')
    await load()
  } catch (error) {
    const err = error as { code?: number; data?: { questionCount?: number }; message?: string }
    if (err.code === 30007) {
      ElMessage.warning(
        `阶段「${stage.name}」关联 ${err.data?.questionCount ?? '若干'} 道题目，删除被阻断；请先处理题目或改用「禁用」`,
      )
    } else {
      handleError(error)
    }
  }
}

// ===== 错误提示 =====

function handleError(error: unknown): void {
  const err = error as { code?: number; message?: string }
  ElMessage.error(err.message ?? '操作失败，请稍后重试')
}
</script>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.stat-cards {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 12px;
}
.stat-card {
  background: var(--card);
  border-radius: var(--radius);
  box-shadow: 0 1px 3px rgba(28, 40, 80, 0.05);
  padding: 14px 16px;
}
.stat-value {
  font-size: 24px;
  font-weight: 800;
  color: var(--primary-deep);
}
.stat-label {
  font-size: 13px;
  font-weight: 600;
  margin-top: 2px;
}
.stat-sub {
  font-size: 11px;
  color: var(--muted);
  margin-top: 2px;
}
.grid-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.grid-head h3 {
  margin: 0;
  font-size: 15px;
}
.subject-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(430px, 1fr));
  gap: 14px;
  min-height: 120px;
}
.subject-card {
  background: var(--card);
  border-radius: var(--radius);
  box-shadow: 0 1px 3px rgba(28, 40, 80, 0.05);
  padding: 16px;
}
.subject-head {
  display: flex;
  gap: 12px;
  align-items: flex-start;
}
.sub-icon {
  width: 42px;
  height: 42px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 22px;
  flex-shrink: 0;
}
.row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.op-group {
  flex-shrink: 0;
}
.grow {
  flex: 1;
  min-width: 0;
}
.sub-stats {
  display: flex;
  gap: 16px;
  margin-top: 12px;
  font-size: 12.5px;
  color: var(--muted);
}
.sub-stats b {
  color: var(--text);
}
.sub-stages {
  margin-top: 12px;
  border-top: 1px dashed var(--line);
  padding-top: 10px;
}
.stage-row {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 5px 0;
  font-size: 13px;
}
.stage-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tiny {
  font-size: 11px;
}
.muted {
  color: var(--muted);
}
.small {
  font-size: 12px;
}
.mt8 {
  margin-top: 8px;
}
.color-dots {
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}
.color-dot {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  border: 2px solid transparent;
  cursor: pointer;
  outline: none;
}
.color-dot.on {
  border-color: var(--text);
  box-shadow: 0 0 0 2px #fff inset;
}
.field-tip {
  color: var(--muted);
  font-size: 12px;
  line-height: 1.6;
  margin: 4px 0 0;
}
.blocked-note {
  background: #fef2f2;
  color: #b91c1c;
  border-radius: 10px;
  padding: 12px 14px;
  font-size: 13px;
  line-height: 1.6;
}
.reference-list {
  margin: 10px 0 0;
  padding-left: 18px;
  color: var(--muted);
  font-size: 13px;
  line-height: 1.9;
}
</style>
