<template>
  <div class="page">
    <div class="card">
      <!-- 批量操作条（A-U03 / A-U05，跨页保留勾选） -->
      <div v-if="canEdit || canDelete" class="batch-bar" :class="{ show: selection.size > 0 }">
        <span>已选择 {{ selection.size }} 项（跨页保留）</span>
        <span class="grow" />
        <template v-if="canEdit">
          <el-button size="small" :icon="CircleCheck" @click="onBatchStatus(1)">批量启用</el-button>
          <el-button size="small" type="warning" plain :icon="CircleClose" @click="onBatchStatus(0)">批量禁用</el-button>
        </template>
        <el-button v-if="canDelete" size="small" type="danger" plain :icon="DeleteFilled" @click="onBatchDelete">
          批量删除
        </el-button>
      </div>

      <!-- 筛选工具条（A-U01） -->
      <div class="toolbar">
        <el-input
          v-model="filters.keyword"
          class="kw"
          placeholder="搜索昵称 / 手机号"
          clearable
          @keyup.enter="reload"
          @clear="reload"
        />
        <el-select v-model="filters.status" class="sel" placeholder="全部状态" clearable @change="reload">
          <el-option label="已启用" :value="1" />
          <el-option label="已禁用" :value="0" />
        </el-select>
        <span class="grow" />
        <el-button :icon="Download" :loading="exporting" @click="onExport">导出列表</el-button>
      </div>

      <!-- 列表（复选框 / 学员 / 手机号 / 注册时间 / 学习天数 / 刷题·面试 / 状态 / 操作） -->
      <el-table :data="rows" v-loading="loading" empty-text="没有找到匹配的学员" @selection-change="onSelectionChange">
        <el-table-column v-if="canEdit || canDelete" type="selection" width="42" />
        <el-table-column label="学员" min-width="170">
          <template #default="{ row }">
            <div class="student-cell">
              <el-avatar :size="30" :src="row.avatar || undefined">{{ row.nickname.slice(0, 1) }}</el-avatar>
              <div class="student-meta">
                <b class="student-link" @click="openDetail(row)">{{ row.nickname }}</b>
                <span class="muted tiny">ID {{ row.id }}</span>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="手机号" width="130">
          <template #default="{ row }"><span class="mono">{{ row.mobileMasked || '--' }}</span></template>
        </el-table-column>
        <el-table-column label="注册时间" width="160">
          <template #default="{ row }"><span class="muted">{{ formatUtc(row.createdAt) }}</span></template>
        </el-table-column>
        <el-table-column label="学习天数" width="100">
          <template #default="{ row }">{{ row.learnDays }} 天</template>
        </el-table-column>
        <el-table-column label="刷题 · 面试" width="130">
          <template #default="{ row }">
            <div class="muted small">刷题 {{ row.practiceCount }} 题</div>
            <div class="muted small">面试 {{ row.interviewCount }} 场</div>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-switch
              :model-value="row.status === 1"
              :disabled="!canEdit"
              @change="(value: string | number | boolean) => onToggleStatus(row, Boolean(value))"
            />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="210" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" :icon="View" @click="openDetail(row)">详情</el-button>
            <el-button v-if="canEdit" link type="primary" size="small" :icon="Key" @click="onResetPassword(row)">
              重置密码
            </el-button>
            <el-button v-if="canDelete" link type="danger" size="small" :icon="Delete" @click="onDelete(row)">
              删除
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pager">
        <el-pagination
          v-model:current-page="page"
          v-model:page-size="pageSize"
          :total="total"
          :page-sizes="[10, 20, 50]"
          layout="total, sizes, prev, pager, next"
          @change="load"
        />
      </div>
      <p class="foot-note">
        禁用是唯一封禁手段：禁用后该学员不得登录、不得练习、不得发起面试，已有令牌立即失效；
        删除为逻辑删除，手机号释放、作答与面试明细保留但解除身份关联；重置密码由服务端生成随机短密码，不得人工输入。
      </p>
    </div>

    <!-- 学员详情（A-U06 / A-U07） -->
    <el-dialog v-model="detailVisible" :title="detailTitle" width="900px" top="6vh">
      <template v-if="detail">
        <el-descriptions :column="4" border size="small">
          <el-descriptions-item label="昵称">{{ detail.profile.nickname }}</el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag size="small" :type="detail.profile.status === 1 ? 'success' : 'info'" effect="light">
              {{ detail.profile.status === 1 ? '已启用' : '已禁用' }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="手机号">{{ detail.profile.mobileMasked || '--' }}</el-descriptions-item>
          <el-descriptions-item label="邮箱">{{ detail.profile.email || '--' }}</el-descriptions-item>
          <el-descriptions-item label="技术方向">{{ detail.profile.preferredSubjectName || '--' }}</el-descriptions-item>
          <el-descriptions-item label="注册时间">{{ formatUtc(detail.profile.createdAt) }}</el-descriptions-item>
          <el-descriptions-item label="最后登录">{{ formatUtc(detail.profile.lastLoginAt) }}</el-descriptions-item>
          <el-descriptions-item label="性别">{{ genderText(detail.profile.gender) }}</el-descriptions-item>
        </el-descriptions>

        <p class="block-label">学习统计（与学员端同源口径）</p>
        <div class="stat-grid">
          <div class="stat-cell"><span class="muted small">学习天数</span><b>{{ detail.stats.learnDays }} 天</b></div>
          <div class="stat-cell"><span class="muted small">已学课程</span><b>{{ detail.stats.learnedCourseCount }}</b></div>
          <div class="stat-cell"><span class="muted small">刷题总数</span><b>{{ detail.stats.practiceCount }}</b></div>
          <div class="stat-cell">
            <span class="muted small">正确率（含重复练习）</span>
            <b>{{ detail.stats.accuracyRate == null ? '--' : `${detail.stats.accuracyRate}%` }}</b>
            <span v-if="detail.stats.practiceCount > 0" class="muted tiny">
              {{ detail.stats.correctCount }} / {{ detail.stats.practiceCount }}
            </span>
          </div>
          <div class="stat-cell"><span class="muted small">累计练习天数</span><b>{{ detail.stats.practiceDays }} 天</b></div>
          <div class="stat-cell"><span class="muted small">连续学习天数</span><b>{{ detail.stats.streakDays }} 天</b></div>
          <div class="stat-cell"><span class="muted small">待复习错题</span><b>{{ detail.stats.wrongPendingCount }}</b></div>
          <div class="stat-cell"><span class="muted small">面试累计（已出报告）</span><b>{{ detail.stats.interviewCount }} 场</b></div>
        </div>

        <p class="block-label">今日面试发起（发起流水是配额唯一事实来源）</p>
        <div class="quota-note">
          今日已发起 <b>{{ detail.todayLaunch.launchedToday }}</b> 次 · 剩余
          <b>{{ detail.todayLaunch.remainingToday }}</b> 次（每日 {{ detail.todayLaunch.dailyQuota }} 次，上海 0 点重置）
        </div>
        <el-table :data="detail.todayLaunch.launches" size="small" empty-text="今日尚未发起面试">
          <el-table-column label="时间" width="160">
            <template #default="{ row }">{{ formatUtc(row.launchedAt) }}</template>
          </el-table-column>
          <el-table-column label="方向" min-width="110">
            <template #default="{ row }">{{ row.subjectName || '--' }}</template>
          </el-table-column>
          <el-table-column label="难度" width="80">
            <template #default="{ row }">{{ difficultyText(row.difficulty) }}</template>
          </el-table-column>
          <el-table-column label="题量" width="70" prop="questionCount" />
          <el-table-column label="状态" width="130">
            <template #default="{ row }">
              <el-tag size="small" :type="launchTagType(row.status)" effect="light">
                {{ launchStatusText(row.status) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="退还时间" width="160">
            <template #default="{ row }"><span class="muted">{{ formatUtc(row.refundedAt) }}</span></template>
          </el-table-column>
        </el-table>

        <p class="block-label">
          面试记录（累计 {{ detail.stats.interviewCount }} 场）
        </p>
        <el-table :data="interviews" size="small" v-loading="interviewLoading" empty-text="该学员还没有完成过面试">
          <el-table-column label="时间" width="160">
            <template #default="{ row }">{{ formatUtc(row.startedAt) }}</template>
          </el-table-column>
          <el-table-column label="方向" width="110">
            <template #default="{ row }">{{ row.subjectName || '--' }}</template>
          </el-table-column>
          <el-table-column label="模板" min-width="140" prop="templateName" show-overflow-tooltip />
          <el-table-column label="难度" width="70">
            <template #default="{ row }">{{ difficultyText(row.difficulty) }}</template>
          </el-table-column>
          <el-table-column label="题数" width="60" prop="questionCount" />
          <el-table-column label="综合分" width="90">
            <template #default="{ row }">
              <span v-if="row.overallScore == null" class="muted">--</span>
              <b v-else :class="scoreClass(row.overallScore)">{{ row.overallScore.toFixed(1) }}</b>
            </template>
          </el-table-column>
          <el-table-column label="评分模式" width="90">
            <template #default="{ row }">
              <el-tag v-if="row.scoreMode === 2" size="small" type="warning" effect="plain">降级</el-tag>
              <span v-else class="muted">正常</span>
            </template>
          </el-table-column>
          <el-table-column label="报告" width="110">
            <template #default="{ row }">
              <el-button
                v-if="row.hasReport"
                link
                type="primary"
                size="small"
                @click="onOpenReport"
              >查看报告</el-button>
              <span v-else class="muted small">未生成</span>
            </template>
          </el-table-column>
        </el-table>
        <el-pagination
          v-model:current-page="interviewPage"
          :page-size="interviewPageSize"
          :total="interviewTotal"
          layout="prev, pager, next, total"
          small
          class="mt12"
          @current-change="loadInterviews"
        />
      </template>
      <template #footer>
        <el-button @click="detailVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <!-- 重置密码结果（明文仅此一次，A-U09） -->
    <el-dialog v-model="resetVisible" title="重置成功" width="440px" :close-on-click-modal="false">
      <div class="quota-note">
        新密码：<b class="mono pwd">{{ resetPassword }}</b>
      </div>
      <p class="field-tip">
        密码由服务端随机生成，请立即线下告知该学员；系统不保存明文，此弹窗关闭后不再显示。该学员已有会话已全部失效。
      </p>
      <template #footer>
        <el-button type="primary" :icon="Check" @click="resetVisible = false">我已记录</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import {
  Check,
  CircleCheck,
  CircleClose,
  Delete,
  DeleteFilled,
  Download,
  Key,
  View,
} from '@element-plus/icons-vue'
import { useUserStore } from '@/store/user'
import {
  batchDeleteStudents,
  batchStudentStatus,
  deleteStudent,
  exportStudents,
  pageStudentInterviews,
  pageStudents,
  resetStudentPassword,
  studentDetail,
  updateStudentStatus,
} from '@/api/student'
import type { StudentDetail, StudentInterviewItem, StudentListItem } from '@/types/api'
import { formatUtc } from '@/utils/format'

const userStore = useUserStore()

const canEdit = computed(() => userStore.hasPermission('student:edit'))
const canDelete = computed(() => userStore.hasPermission('student:delete'))

const loading = ref(false)
const rows = ref<StudentListItem[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)
const selection = ref(new Set<number>())
const exporting = ref(false)
const filters = reactive<{ keyword: string; status?: number }>({ keyword: '' })

onMounted(load)

async function load(): Promise<void> {
  loading.value = true
  try {
    const result = await pageStudents({
      keyword: filters.keyword.trim() || undefined,
      status: filters.status,
      page: page.value,
      pageSize: pageSize.value,
    })
    rows.value = result.list
    total.value = result.total
  } finally {
    loading.value = false
  }
}

function reload(): void {
  page.value = 1
  selection.value = new Set()
  load()
}

function onSelectionChange(selected: StudentListItem[]): void {
  selection.value = new Set(selected.map((row) => row.id))
}

async function onToggleStatus(row: StudentListItem, enabled: boolean): Promise<void> {
  const status = enabled ? 1 : 0
  try {
    await ElMessageBox.confirm(
      enabled
        ? `启用学员「${row.nickname}」？该学员将恢复登录与练习能力。`
        : `禁用学员「${row.nickname}」？禁用后不得登录、不得练习、不得发起面试，其已有访问令牌立即失效。`,
      enabled ? '启用学员' : '禁用学员',
      { confirmButtonText: '确认', cancelButtonText: '取消', type: enabled ? 'info' : 'warning' },
    )
  } catch {
    return
  }
  try {
    await updateStudentStatus(row.id, status)
    row.status = status
    ElMessage.success(enabled ? '已启用' : '已禁用，其已有会话即时失效')
  } catch (error) {
    handleError(error)
  }
  load()
}

async function onBatchStatus(status: number): Promise<void> {
  if (selection.value.size === 0) {
    ElMessage.warning('请先勾选学员')
    return
  }
  try {
    await ElMessageBox.confirm(
      `${status === 1 ? '批量启用' : '批量禁用'} ${selection.value.size} 个学员？` +
        (status === 1 ? '' : '禁用后不得登录、不得练习、不得发起面试，已有访问令牌立即失效。'),
      status === 1 ? '批量启用' : '批量禁用',
      { confirmButtonText: '确认', cancelButtonText: '取消', type: 'warning' },
    )
  } catch {
    return
  }
  try {
    const result = await batchStudentStatus([...selection.value], status)
    showBatchResult(result, status === 1 ? '已启用' : '已禁用')
  } catch (error) {
    handleError(error)
  }
  reload()
}

async function onDelete(row: StudentListItem): Promise<void> {
  try {
    await ElMessageBox.confirm(
      `删除学员账号「${row.nickname}」？\n该学员有 ${row.practiceCount} 条练习记录、${row.interviewCount} 场面试记录。\n` +
        '删除为逻辑删除：手机号释放，作答与面试明细保留用于群体统计但解除身份关联，此操作不可恢复。',
      '删除学员',
      { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' },
    )
  } catch {
    return
  }
  try {
    const result = await deleteStudent(row.id)
    ElMessage.success(`已删除（保留练习 ${result.practiceCount} 条、面试 ${result.interviewCount} 场）`)
  } catch (error) {
    handleError(error)
  }
  reload()
}

async function onBatchDelete(): Promise<void> {
  if (selection.value.size === 0) {
    ElMessage.warning('请先勾选学员')
    return
  }
  try {
    await ElMessageBox.confirm(
      `批量删除 ${selection.value.size} 个学员账号？\n逻辑删除：手机号释放、作答与面试明细保留但解除身份关联，此操作不可恢复。`,
      '批量删除',
      { confirmButtonText: '批量删除', cancelButtonText: '取消', type: 'warning' },
    )
  } catch {
    return
  }
  try {
    const result = await batchDeleteStudents([...selection.value])
    showBatchResult(result, '已删除')
  } catch (error) {
    handleError(error)
  }
  reload()
}

function showBatchResult(
  result: { success: number; skipped: { id: number; reason: string }[] },
  verb: string,
): void {
  const skipText = result.skipped.map((item) => `学员 ${item.id}：${item.reason}`).join('；')
  ElMessage({
    type: result.skipped.length ? 'warning' : 'success',
    message: `${verb} ${result.success} 个学员${skipText ? `；跳过：${skipText}` : ''}`,
    duration: 5000,
  })
}

async function onResetPassword(row: StudentListItem): Promise<void> {
  try {
    await ElMessageBox.confirm(
      `重置学员「${row.nickname}」的密码？\n将生成随机短密码（不由人输入），作为换号停机等场景的兜底路径；重置后请线下告知本人。`,
      '重置密码',
      { confirmButtonText: '重置', cancelButtonText: '取消', type: 'warning' },
    )
  } catch {
    return
  }
  try {
    const result = await resetStudentPassword(row.id)
    resetPassword.value = result.newPassword
    resetVisible.value = true
  } catch (error) {
    handleError(error)
  }
}

async function onExport(): Promise<void> {
  exporting.value = true
  try {
    const blob = await exportStudents({
      keyword: filters.keyword.trim() || undefined,
      status: filters.status,
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `学员列表_${new Date().toISOString().slice(0, 10)}.xlsx`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    ElMessage.success('已导出，导出动作已记入操作日志')
  } catch (error) {
    handleError(error)
  } finally {
    exporting.value = false
  }
}

// ===== 详情（A-U06 / A-U07）=====

const detailVisible = ref(false)
const detail = ref<StudentDetail | null>(null)
const detailTitle = computed(() => (detail.value ? `学员详情 · ${detail.value.profile.nickname}` : '学员详情'))

const interviews = ref<StudentInterviewItem[]>([])
const interviewTotal = ref(0)
const interviewPage = ref(1)
const interviewPageSize = 5
const interviewLoading = ref(false)
const currentStudentId = ref<number | null>(null)

async function openDetail(row: StudentListItem): Promise<void> {
  currentStudentId.value = row.id
  detail.value = null
  interviews.value = []
  interviewTotal.value = 0
  interviewPage.value = 1
  detailVisible.value = true
  try {
    detail.value = await studentDetail(row.id)
    await loadInterviews()
  } catch (error) {
    detailVisible.value = false
    handleError(error)
  }
}

async function loadInterviews(): Promise<void> {
  if (currentStudentId.value == null) return
  interviewLoading.value = true
  try {
    const result = await pageStudentInterviews(currentStudentId.value, interviewPage.value, interviewPageSize)
    interviews.value = result.list
    interviewTotal.value = result.total
  } finally {
    interviewLoading.value = false
  }
}

function onOpenReport(): void {
  ElMessage.info('面试报告详情（A-N01）随面试模块接口接入后开放')
}

// ===== 展示映射 =====

function genderText(gender: number): string {
  return gender === 1 ? '男' : gender === 2 ? '女' : '保密'
}

function difficultyText(difficulty: number): string {
  return difficulty === 1 ? '简单' : difficulty === 3 ? '困难' : '中等'
}

function launchStatusText(status: number): string {
  return status === 2 ? '已完成' : status === 3 ? '出题失败已退还' : '进行中'
}

function launchTagType(status: number): 'success' | 'warning' | 'info' {
  return status === 2 ? 'success' : status === 3 ? 'warning' : 'info'
}

function scoreClass(score: number | null): string {
  if (score == null) return ''
  return score >= 8 ? 'score-good' : score >= 6 ? 'score-mid' : 'score-bad'
}

// ===== 重置密码 / 错误提示 =====

const resetVisible = ref(false)
const resetPassword = ref('')

function handleError(error: unknown): void {
  const err = error as { code?: number; message?: string }
  const texts: Record<number, string> = {
    10002: '无权限执行此操作',
    10003: '学员不存在或已删除',
    10004: '数据已被修改，请刷新后重试',
  }
  ElMessage.error(texts[err.code ?? 0] ?? err.message ?? '操作失败，请稍后重试')
}
</script>

<style scoped>
.page {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.card {
  background: var(--card);
  border-radius: var(--radius);
  box-shadow: 0 1px 3px rgba(28, 40, 80, 0.05);
  padding: 16px;
}
.batch-bar {
  display: none;
  align-items: center;
  gap: 8px;
  background: var(--primary-soft);
  border-radius: 10px;
  padding: 8px 12px;
  font-size: 13px;
  color: var(--primary-deep);
  margin-bottom: 12px;
}
.batch-bar.show {
  display: flex;
}
.grow {
  flex: 1;
}
.toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}
.toolbar .kw {
  width: 240px;
}
.toolbar .sel {
  width: 150px;
}
.student-cell {
  display: flex;
  align-items: center;
  gap: 10px;
}
.student-meta {
  display: flex;
  flex-direction: column;
  line-height: 1.4;
}
.student-link {
  cursor: pointer;
}
.student-link:hover {
  color: var(--primary);
}
.mono {
  font-family: 'JetBrains Mono', Consolas, monospace;
  font-size: 13px;
}
.muted {
  color: var(--muted);
}
.small {
  font-size: 12px;
}
.tiny {
  font-size: 11px;
}
.pager {
  display: flex;
  justify-content: flex-end;
  margin-top: 14px;
}
.foot-note {
  color: var(--muted);
  font-size: 12px;
  line-height: 1.7;
  margin-top: 10px;
}
.block-label {
  font-weight: 600;
  font-size: 13px;
  margin: 16px 0 8px;
}
.stat-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}
.stat-cell {
  display: flex;
  flex-direction: column;
  gap: 2px;
  background: var(--primary-soft);
  border-radius: 10px;
  padding: 10px 12px;
}
.stat-cell b {
  font-size: 16px;
  color: var(--primary-deep);
}
.quota-note {
  background: var(--info-bg, #edf2ff);
  border-radius: 10px;
  padding: 10px 14px;
  font-size: 13px;
  margin-bottom: 10px;
}
.field-tip {
  color: var(--muted);
  font-size: 12px;
  line-height: 1.6;
  margin-top: 10px;
}
.pwd {
  font-size: 16px;
  color: var(--primary-deep);
}
.mt12 {
  margin-top: 12px;
}
.score-good {
  color: #2f9e44;
}
.score-mid {
  color: #e8590c;
}
.score-bad {
  color: #d6336c;
}
</style>
