<template>
  <div class="page">
    <!-- 统计卡（A-C01：课程总数 / 总时长 / 关联学科数，其他学科不计入） -->
    <div class="stat-cards">
      <div class="stat-card">
        <div class="stat-value">{{ stats?.courseCount ?? '--' }}</div>
        <div class="stat-label">课程总数</div>
        <div class="stat-sub">独立课程库，全局共享</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">{{ stats ? formatDuration(stats.totalDurationMinutes) : '--' }}</div>
        <div class="stat-label">总时长</div>
        <div class="stat-sub">小时:分钟 汇总</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">{{ stats?.linkedSubjectCount ?? '--' }}</div>
        <div class="stat-label">关联学科数</div>
        <div class="stat-sub">「其他学科」不计入（结论 65）</div>
      </div>
    </div>

    <!-- 孤课提示（需求 10.5 界面要求） -->
    <el-alert
      v-if="stats && stats.orphanCount > 0"
      type="warning"
      :closable="false"
      class="orphan-alert"
    >
      有 {{ stats.orphanCount }} 门课程尚未被任何路线引用（孤课）。
      <el-button size="small" link type="primary" @click="toggleOrphan">
        {{ filters.orphan ? '查看全部' : '只看孤课' }}
      </el-button>
    </el-alert>

    <div class="card">
      <!-- 筛选工具条 -->
      <div class="toolbar">
        <el-input
          v-model="filters.keyword"
          class="kw"
          placeholder="搜索课程标题"
          clearable
          @keyup.enter="reload"
          @clear="reload"
        />
        <el-select v-model="filters.subjectId" class="sel" placeholder="全部学科" clearable @change="reload">
          <el-option v-for="s in subjectList" :key="s.id" :label="s.name" :value="s.id" />
          <el-option label="其他学科" :value="0" />
        </el-select>
        <el-select v-model="filters.source" class="sel" placeholder="全部来源" clearable @change="reload">
          <el-option label="B站" :value="1" />
          <el-option label="其他" :value="2" />
        </el-select>
        <span class="grow" />
        <el-button v-if="canAdd" :icon="Upload" @click="importVisible = true">批量导入</el-button>
        <el-button v-if="canAdd" type="primary" :icon="Plus" @click="openEdit(null)">新增课程</el-button>
      </div>

      <!-- 课程列表（A-C02） -->
      <el-table :data="rows" v-loading="loading" empty-text="没有匹配的课程，试试调整筛选">
        <el-table-column type="index" label="序号" width="60" :index="indexOffset" />
        <el-table-column label="封面" width="92">
          <template #default="{ row }">
            <!-- B 站图床带 Referer 防盗链：no-referrer 绕过；加载失败回退占位块 -->
            <img
              v-if="row.coverUrl && !coverFailed.has(row.id)"
              :src="httpsCover(row.coverUrl)"
              class="cover"
              alt="封面"
              referrerpolicy="no-referrer"
              loading="lazy"
              @error="coverFailed.add(row.id)"
            />
            <div v-else class="cover cover-fallback">B</div>
          </template>
        </el-table-column>
        <el-table-column label="课程名称" min-width="220">
          <template #default="{ row }">
            <b>{{ row.name }}</b>
            <div v-if="row.referencedRouteNames.length" class="muted tiny">
              被引用：{{ row.referencedRouteNames.join('、') }}
            </div>
            <div v-else class="tiny">
              <el-tag size="small" type="warning" effect="light">孤课</el-tag>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="BV号" width="150">
          <template #default="{ row }">
            <span class="mono">{{ row.bvid ?? '--' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="时长" width="90">
          <template #default="{ row }">{{ formatDuration(row.durationMinutes) }}</template>
        </el-table-column>
        <el-table-column label="学科" min-width="150">
          <template #default="{ row }">
            <el-tag
              v-for="name in row.subjectNames"
              :key="name"
              size="small"
              type="primary"
              effect="light"
              class="subject-tag"
            >
              {{ name }}
            </el-tag>
            <el-tag v-if="row.subjectNames.length === 0" size="small" type="info" effect="light">
              其他学科
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="来源" width="70">
          <template #default="{ row }">{{ row.source === 1 ? 'B站' : '其他' }}</template>
        </el-table-column>
        <el-table-column label="播放量" width="90">
          <template #default="{ row }">
            <span class="muted">{{ formatPlayCount(row.playCount) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button v-if="canEdit" link type="primary" size="small" @click="openEdit(row)">编辑</el-button>
            <el-button v-if="row.link" link type="primary" size="small" @click="openLink(row.link)">打开</el-button>
            <el-button v-if="canDelete" link type="danger" size="small" @click="onDelete(row)">删除</el-button>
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
    </div>

    <!-- 新增 / 编辑课程（A-C03 / A-C04） -->
    <el-dialog v-model="editVisible" :title="editForm.id ? '编辑课程' : '新增课程'" width="520px">
      <el-form label-width="100px">
        <el-form-item label="课程名称" required>
          <el-input v-model="editForm.name" maxlength="100" />
        </el-form-item>
        <el-form-item label="封面 URL">
          <el-input v-model="editForm.coverUrl" maxlength="500" placeholder="https://…（外链，不经过上传接口）" />
        </el-form-item>
        <el-form-item label="时长" required>
          <div class="row">
            <el-input-number v-model="editForm.hours" :min="0" :max="9999" controls-position="right" />
            <span>小时</span>
            <el-input-number v-model="editForm.minutes" :min="0" :max="59" controls-position="right" />
            <span>分钟</span>
          </div>
        </el-form-item>
        <el-form-item label="所属学科">
          <el-select
            v-model="editForm.subjectIds"
            multiple
            class="block"
            placeholder="不选=其他学科（兜底）；首个为主学科"
          >
            <el-option v-for="s in subjectList" :key="s.id" :label="s.name" :value="s.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="来源" required>
          <el-radio-group v-model="editForm.source">
            <el-radio :value="1">B站</el-radio>
            <el-radio :value="2">其他</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="课程链接">
          <el-input v-model="editForm.link" maxlength="500" placeholder="https://www.bilibili.com/video/BV…" />
          <p class="field-tip">B 站链接由服务端解析 BV 号落库；播放量为人工维护展示字段，不在表单录入。</p>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submitEdit">保存</el-button>
      </template>
    </el-dialog>

    <!-- 批量导入（A-C06 / A-C07：Excel 两段式，2026-11-29 D4-20） -->
    <el-dialog v-model="importVisible" title="课程批量导入（Excel）" width="720px">
      <div class="import-note">
        <b>两段式导入：</b>① 选择 Excel 文件解析预览（逐行校验）→ ② 确认后<b>单事务全量入库</b>。
        列：课程名称 / 所属学科 / 来源 / 时长（分钟）/ BV号 / 封面。
        「所属学科」支持逗号分隔多学科（首个为主学科）；未命中词表的学科忽略并计警告，全部未命中归「其他学科」。
      </div>
      <input ref="fileInput" type="file" accept=".xlsx,.xls" class="file-input" @change="onFileChange" />
      <div class="row mt12">
        <el-button :icon="Download" @click="downloadTemplate">下载导入模板</el-button>
        <el-button :icon="Upload" :loading="parsing" @click="fileInput?.click()">选择文件并解析预览</el-button>
        <span v-if="pickedFileName" class="muted tiny ml8">{{ pickedFileName }}</span>
      </div>

      <template v-if="preview">
        <div class="row mt12 summary">
          <span>共 {{ preview.totalRows }} 行</span>
          <el-tag size="small" type="success" effect="light">有效 {{ preview.validRows.length }}</el-tag>
          <el-tag size="small" type="danger" effect="light">无效 {{ preview.invalidRows.length }}</el-tag>
          <el-tag v-if="preview.warningCount > 0" size="small" type="warning" effect="light">
            警告 {{ preview.warningCount }}（学科未命中词表）
          </el-tag>
        </div>
        <el-table v-if="preview.validRows.length" :data="preview.validRows" size="small" class="mt8" max-height="220">
          <el-table-column label="行号" prop="row" width="60" />
          <el-table-column label="课程名称" prop="name" min-width="150" show-overflow-tooltip />
          <el-table-column label="学科" min-width="130" show-overflow-tooltip>
            <template #default="{ row }">{{ row.subjectNames.join('、') || '其他学科' }}</template>
          </el-table-column>
          <el-table-column label="时长" width="80">
            <template #default="{ row }">{{ row.durationMinutes }} 分钟</template>
          </el-table-column>
          <el-table-column label="BV号" width="130">
            <template #default="{ row }"><span class="mono">{{ row.bvid ?? '--' }}</span></template>
          </el-table-column>
          <el-table-column label="说明" min-width="140">
            <template #default="{ row }">
              <span v-if="row.warning" class="warn-text">{{ row.warning }}</span>
              <span v-else class="muted tiny">有效</span>
            </template>
          </el-table-column>
        </el-table>
        <el-table v-if="preview.invalidRows.length" :data="preview.invalidRows" size="small" class="mt8" max-height="180">
          <el-table-column label="无效行" prop="row" width="70" />
          <el-table-column label="字段" prop="field" width="100" />
          <el-table-column label="原因" prop="reason" min-width="220" show-overflow-tooltip />
        </el-table>
      </template>

      <template #footer>
        <el-button @click="importVisible = false">取消</el-button>
        <el-button
          type="primary"
          :disabled="!preview || preview.validRows.length === 0"
          :loading="importing"
          @click="confirmImport"
        >
          确认导入（{{ preview?.validRows.length ?? 0 }} 门）
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Download, Plus, Upload } from '@element-plus/icons-vue'
import { useUserStore } from '@/store/user'
import {
  createCourse,
  deleteCourse,
  fetchCourseTemplate,
  getCourseStats,
  importCourseConfirm,
  importCoursePreview,
  pageCourses,
  updateCourse,
} from '@/api/course'
import { subjectOptions } from '@/api/subject'
import type { CourseImportPreview, CourseStats, CourseView } from '@/types/api'

const userStore = useUserStore()
const canAdd = computed(() => userStore.hasPermission('course:add'))
const canEdit = computed(() => userStore.hasPermission('course:edit'))
const canDelete = computed(() => userStore.hasPermission('course:delete'))

const loading = ref(false)
const rows = ref<CourseView[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)
const stats = ref<CourseStats | null>(null)
const subjectList = ref<{ id: number; name: string }[]>([])
const filters = reactive<{ keyword: string; subjectId?: number; source?: number; orphan?: boolean }>({
  keyword: '',
})

onMounted(async () => {
  await load()
  try {
    subjectList.value = await subjectOptions()
  } catch (error) {
    handleError(error)
  }
})

async function load(): Promise<void> {
  loading.value = true
  try {
    const result = await pageCourses({
      keyword: filters.keyword.trim() || undefined,
      subjectId: filters.subjectId,
      source: filters.source,
      orphan: filters.orphan,
      page: page.value,
      pageSize: pageSize.value,
    })
    rows.value = result.list
    total.value = result.total
  } catch (error) {
    handleError(error)
  } finally {
    loading.value = false
  }
  try {
    stats.value = await getCourseStats()
  } catch {
    // 统计卡失败不影响主列表
  }
}

function toggleOrphan(): void {
  filters.orphan = !filters.orphan
  reload()
}

function reload(): void {
  page.value = 1
  load()
}

function indexOffset(index: number): number {
  return (page.value - 1) * pageSize.value + index + 1
}

function formatDuration(minutes: number | null | undefined): string {
  if (minutes == null) return '--'
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return `${h}:${String(m).padStart(2, '0')}`
}

function formatPlayCount(count: number | null): string {
  if (count == null) return '--'
  return count >= 10000 ? `${(count / 10000).toFixed(1)}万` : String(count)
}

/** 加载失败的课程 id（回退占位块；响应式用 ref 包装的 Set） */
const coverFailed = ref(new Set<number>())

/** 展示层兜底：历史数据里 B 站图床 http 链接升级 https（与后端落库归一化同口径） */
function httpsCover(url: string): string {
  return url.replace(/^http:\/\/([A-Za-z0-9]+\.)?hdslb\.com\//, 'https://$1hdslb.com/')
}

function openLink(link: string): void {
  window.open(link, '_blank', 'noopener')
}

// ===== 新增 / 编辑（A-C03/A-C04） =====

const editVisible = ref(false)
const saving = ref(false)
const editForm = reactive<{
  id?: number
  name: string
  coverUrl: string
  hours: number
  minutes: number
  subjectIds: number[]
  source: number
  link: string
  version?: number
}>({ name: '', coverUrl: '', hours: 0, minutes: 30, subjectIds: [], source: 1, link: '' })

function openEdit(course: CourseView | null): void {
  editForm.id = course?.id
  editForm.name = course?.name ?? ''
  editForm.coverUrl = course?.coverUrl ?? ''
  const minutes = course?.durationMinutes ?? 30
  editForm.hours = Math.floor(minutes / 60)
  editForm.minutes = minutes % 60
  editForm.subjectIds = course?.subjectIds ? [...course.subjectIds] : []
  editForm.source = course?.source ?? 1
  editForm.link = course?.link ?? ''
  editForm.version = course?.version
  editVisible.value = true
}

async function submitEdit(): Promise<void> {
  if (!editForm.name.trim()) {
    ElMessage.warning('课程名称不能为空')
    return
  }
  if (!editForm.link.trim()) {
    ElMessage.warning('课程链接不能为空')
    return
  }
  saving.value = true
  try {
    const payload = {
      name: editForm.name.trim(),
      coverUrl: editForm.coverUrl.trim() || undefined,
      durationMinutes: editForm.hours * 60 + editForm.minutes,
      subjectIds: editForm.subjectIds,
      source: editForm.source,
      link: editForm.link.trim(),
      version: editForm.version,
    }
    if (editForm.id) {
      await updateCourse(editForm.id, payload)
      ElMessage.success('已保存（BV 号随链接重新解析）')
    } else {
      await createCourse(payload)
      ElMessage.success('已创建')
    }
    editVisible.value = false
    reload()
  } catch (error) {
    handleError(error)
  } finally {
    saving.value = false
  }
}

// ===== 删除（A-C05：被引用阻断三态提示） =====

async function onDelete(course: CourseView): Promise<void> {
  try {
    await ElMessageBox.confirm(`删除课程「${course.name}」？被路线引用时删除将被阻断。`, '删除课程', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning',
    })
  } catch {
    return
  }
  try {
    await deleteCourse(course.id)
    ElMessage.success('已删除')
    reload()
  } catch (error) {
    const err = error as { code?: number; data?: { routeCount?: number }; message?: string }
    if (err.code === 30007) {
      ElMessage.warning(`「${course.name}」被 ${err.data?.routeCount ?? '若干'} 条路线引用，删除被阻断；请先在对应路线中取消引用`)
    } else {
      handleError(error)
    }
  }
}

// ===== 批量导入（A-C06/A-C07，Excel 两段式 D4-20） =====

const importVisible = ref(false)
const parsing = ref(false)
const importing = ref(false)
const preview = ref<CourseImportPreview | null>(null)
const pickedFileName = ref('')
const fileInput = ref<HTMLInputElement | null>(null)

async function onFileChange(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  pickedFileName.value = file.name
  parsing.value = true
  preview.value = null
  try {
    preview.value = await importCoursePreview(file)
  } catch (error) {
    handleError(error)
  } finally {
    parsing.value = false
  }
}

async function downloadTemplate(): Promise<void> {
  try {
    const blob = await fetchCourseTemplate()
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = '课程导入模板.xlsx'
    link.click()
    URL.revokeObjectURL(url)
  } catch (error) {
    handleError(error)
  }
}

async function confirmImport(): Promise<void> {
  if (!preview.value) return
  importing.value = true
  try {
    const count = await importCourseConfirm(preview.value.previewToken)
    ElMessage.success(`已导入 ${count} 门课程`)
    importVisible.value = false
    preview.value = null
    pickedFileName.value = ''
    reload()
  } catch (error) {
    handleError(error)
  } finally {
    importing.value = false
  }
}

function handleError(error: unknown): void {
  const err = error as { code?: number; message?: string; fieldErrors?: Record<string, string> }
  if (err.code === 10000 && err.fieldErrors) {
    ElMessage.error(Object.values(err.fieldErrors).join('；') || '参数校验失败')
    return
  }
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
  grid-template-columns: repeat(3, 1fr);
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
.orphan-alert {
  border-radius: 10px;
}
.card {
  background: var(--card);
  border-radius: var(--radius);
  box-shadow: 0 1px 3px rgba(28, 40, 80, 0.05);
  padding: 16px;
}
.toolbar {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}
.toolbar .kw {
  width: 220px;
}
.toolbar .sel {
  width: 150px;
}
.grow {
  flex: 1;
}
.row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.cover {
  width: 68px;
  height: 42px;
  object-fit: cover;
  border-radius: 6px;
  background: #eef2f8;
}
.cover-fallback {
  display: flex;
  align-items: center;
  justify-content: center;
  color: #fff;
  font-weight: 800;
  background: linear-gradient(135deg, #34d399, #22d3ee);
}
.subject-tag {
  margin-right: 4px;
  margin-bottom: 2px;
}
.file-input {
  display: none;
}
.summary {
  font-size: 13px;
  color: var(--muted);
}
.ml8 {
  margin-left: 8px;
}
.mono {
  font-family: 'JetBrains Mono', Consolas, monospace;
  font-size: 12px;
}
.muted {
  color: var(--muted);
}
.tiny {
  font-size: 11px;
  color: var(--muted);
}
.pager {
  display: flex;
  justify-content: flex-end;
  margin-top: 14px;
}
.block {
  width: 100%;
}
.field-tip {
  color: var(--muted);
  font-size: 12px;
  line-height: 1.6;
  margin: 4px 0 0;
}
.import-note {
  background: var(--primary-soft);
  border-radius: 10px;
  padding: 10px 14px;
  font-size: 13px;
  color: var(--primary-deep);
  line-height: 1.7;
}
.field-label {
  font-size: 12px;
  color: var(--muted);
  margin: 12px 0 4px;
}
.code-block {
  background: #f6f8fb;
  border-radius: 8px;
  padding: 8px 12px;
  font-family: 'JetBrains Mono', Consolas, monospace;
  font-size: 12px;
  color: #414958;
  word-break: break-all;
}
.warn-note {
  background: #fffbeb;
  color: #b45309;
  border-radius: 8px;
  padding: 8px 12px;
  font-size: 12.5px;
}
.warn-text {
  color: #b45309;
  font-size: 12px;
}
.mt8 {
  margin-top: 8px;
}
.mt12 {
  margin-top: 12px;
}
</style>
