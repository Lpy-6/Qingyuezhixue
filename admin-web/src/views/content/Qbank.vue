<template>
  <div class="page">
    <!-- 统计卡（A-Q01） -->
    <div class="stat-cards">
      <div class="stat-card">
        <div class="stat-value">{{ stats?.total ?? '--' }}</div>
        <div class="stat-label">题目总数</div>
      </div>
      <div class="stat-card">
        <div class="stat-value ok">{{ stats?.published ?? '--' }}</div>
        <div class="stat-label">已上架</div>
      </div>
      <div class="stat-card">
        <div class="stat-value warn">{{ stats?.pendingReview ?? '--' }}</div>
        <div class="stat-label">待审核</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">{{ stats?.singleCount ?? '--' }}</div>
        <div class="stat-label">单选</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">{{ stats?.multipleCount ?? '--' }}</div>
        <div class="stat-label">多选</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">{{ stats?.judgeCount ?? '--' }}</div>
        <div class="stat-label">判断</div>
      </div>
      <div class="stat-card">
        <div class="stat-value">{{ stats?.essayCount ?? '--' }}</div>
        <div class="stat-label">简答</div>
      </div>
    </div>

    <div class="card">
      <!-- 批量操作条 -->
      <div v-if="canEdit || canDelete" class="batch-bar" :class="{ show: selection.size > 0 }">
        <span>已选择 {{ selection.size }} 道题目</span>
        <span class="grow" />
        <el-button v-if="canEdit" size="small" @click="onBatchStatus('on')">批量上架</el-button>
        <el-button v-if="canEdit" size="small" type="warning" plain @click="onBatchStatus('off')">批量下架</el-button>
        <el-button v-if="canEdit" size="small" type="primary" plain @click="openBatchKnowledge">批量设知识点</el-button>
        <el-button v-if="canDelete" size="small" type="danger" plain @click="onBatchDelete">批量删除</el-button>
      </div>

      <!-- 筛选工具条 -->
      <div class="toolbar">
        <el-input
          v-model="filters.keyword"
          class="kw"
          placeholder="搜索题干"
          clearable
          @keyup.enter="reload"
          @clear="reload"
        />
        <el-select v-model="filters.subjectId" class="sel" placeholder="全部学科" clearable @change="onSubjectChange">
          <el-option v-for="s in subjectList" :key="s.id" :label="s.name" :value="s.id" />
        </el-select>
        <el-select v-model="filters.stageId" class="sel" placeholder="全部阶段" clearable @change="reload">
          <el-option-group v-for="group in stageGroups" :key="group.label" :label="group.label">
            <el-option v-for="stage in group.stages" :key="stage.id" :label="stage.name" :value="stage.id" />
          </el-option-group>
        </el-select>
        <el-select v-model="filters.type" class="sel" placeholder="全部题型" clearable @change="reload">
          <el-option v-for="(label, value) in TYPE_LABELS" :key="value" :label="label" :value="value" />
        </el-select>
        <el-select v-model="filters.difficulty" class="sel" placeholder="全部难度" clearable @change="reload">
          <el-option v-for="(label, value) in DIFFICULTY_LABELS" :key="value" :label="label" :value="value" />
        </el-select>
        <el-select v-model="filters.status" class="sel" placeholder="全部状态" clearable @change="reload">
          <el-option v-for="(label, value) in STATUS_LABELS" :key="value" :label="label" :value="value" />
        </el-select>
        <span class="grow" />
        <el-button v-if="canImport" :icon="Download" @click="downloadTemplate">模板</el-button>
        <el-button v-if="canImport" :icon="Upload" @click="importVisible = true">Excel 导入</el-button>
        <el-button v-if="canExport" :icon="Download" :loading="exporting" @click="onExport">导出</el-button>
        <el-button v-if="canAdd" type="primary" :icon="Plus" @click="openEdit(null)">新增题目</el-button>
      </div>

      <!-- 列表（A-Q02） -->
      <el-table
        :data="rows"
        v-loading="loading"
        empty-text="没有匹配的题目"
        @selection-change="onSelectionChange"
      >
        <el-table-column v-if="canEdit || canDelete" type="selection" width="42" />
        <el-table-column prop="id" label="ID" width="64" />
        <el-table-column label="题目" min-width="260">
          <template #default="{ row }">
            <b class="stem" @click="openDetail(row)">{{ row.content }}</b>
          </template>
        </el-table-column>
        <el-table-column label="阶段" width="150">
          <template #default="{ row }">
            <div>{{ row.stageName ?? '--' }}</div>
            <div class="muted tiny">{{ row.subjectName ?? '' }}</div>
          </template>
        </el-table-column>
        <el-table-column label="类型" width="70">
          <template #default="{ row }">
            <el-tag size="small" effect="plain">{{ TYPE_LABELS[row.type] }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="难度" width="70">
          <template #default="{ row }">{{ DIFFICULTY_LABELS[row.difficulty] }}</template>
        </el-table-column>
        <el-table-column label="状态" width="86">
          <template #default="{ row }">
            <el-tag size="small" :type="statusTagType(row.status)" effect="light">
              {{ STATUS_LABELS[row.status] ?? row.status }}
            </el-tag>
            <el-tooltip v-if="row.status === 5" :content="row.rejectReason ?? ''" placement="top">
              <span class="reject-dot">!</span>
            </el-tooltip>
          </template>
        </el-table-column>
        <el-table-column label="创建时间" width="150">
          <template #default="{ row }"><span class="muted">{{ formatUtc(row.createdAt) }}</span></template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="openDetail(row)">详情</el-button>
            <el-button v-if="canEdit" link type="primary" size="small" @click="openEdit(row)">编辑</el-button>
            <el-button v-if="canAudit && row.status === 3" link type="success" size="small" @click="openAudit(row)">审核</el-button>
            <el-button v-if="canEdit && row.status === 1" link type="warning" size="small" @click="onStatusAction(row, 'off')">下架</el-button>
            <el-button v-if="canEdit && row.status === 2" link type="primary" size="small" @click="onStatusAction(row, 'on')">重新上架</el-button>
            <el-button v-if="canEdit && row.status === 5" link type="primary" size="small" @click="onResubmit(row)">重新提交</el-button>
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

    <!-- 新增 / 编辑题目（A-Q04 / A-Q05） -->
    <el-dialog v-model="editVisible" :title="editForm.id ? `编辑题目 · #${editForm.id}（状态保持原状态）` : '新增题目（提交后进入待审核）'" width="680px" top="6vh">
      <el-form label-width="90px">
        <el-form-item label="所属阶段" required>
          <el-select v-model="editForm.stageId" class="block" placeholder="选择阶段（按学科分组）">
            <el-option-group v-for="group in stageGroups" :key="group.label" :label="group.label">
              <el-option v-for="stage in group.stages" :key="stage.id" :label="stage.name" :value="stage.id" />
            </el-option-group>
          </el-select>
        </el-form-item>
        <div class="form-grid">
          <el-form-item label="题型" required>
            <el-select v-model="editForm.type" @change="onTypeChange">
              <el-option v-for="(label, value) in TYPE_LABELS" :key="value" :label="label" :value="value" />
            </el-select>
          </el-form-item>
          <el-form-item label="难度">
            <el-select v-model="editForm.difficulty">
              <el-option v-for="(label, value) in DIFFICULTY_LABELS" :key="value" :label="label" :value="value" />
            </el-select>
          </el-form-item>
        </div>
        <el-form-item label="题干" required>
          <el-input v-model="editForm.content" type="textarea" :rows="3" />
        </el-form-item>
        <template v-if="editForm.type === 1 || editForm.type === 2">
          <el-form-item
            v-for="(option, index) in editForm.options"
            :key="index"
            :label="`选项 ${option.key}`"
          >
            <div class="row grow">
              <el-input v-model="option.text" maxlength="500" />
              <el-checkbox v-model="option.isCorrect">
                {{ editForm.type === 1 ? '正确项' : '正确项' }}
              </el-checkbox>
            </div>
          </el-form-item>
          <p class="field-tip">单选 1 个正确项、多选至少 2 个；选项内容非空即计入。</p>
        </template>
        <el-form-item v-if="editForm.type === 3" label="正确答案" required>
          <el-radio-group v-model="editForm.answer">
            <el-radio value="正确">正确</el-radio>
            <el-radio value="错误">错误</el-radio>
          </el-radio-group>
        </el-form-item>
        <template v-if="editForm.type === 4">
          <el-form-item label="参考答案" required>
            <el-input v-model="editForm.answer" type="textarea" :rows="3" />
          </el-form-item>
          <el-form-item label="得分点" required>
            <div class="grow">
              <div v-for="(point, index) in editForm.scoringPoints" :key="index" class="row mb8">
                <el-input v-model="editForm.scoringPoints[index]" placeholder="得分点描述" />
                <el-button :icon="Delete" circle size="small" @click="editForm.scoringPoints.splice(index, 1)" />
              </div>
              <el-button size="small" :icon="Plus" @click="editForm.scoringPoints.push('')">添加得分点</el-button>
              <p class="field-tip">简答题判分依赖得分点，至少 2 个（结论 34）；AI 判分 ≥6 分判对。</p>
            </div>
          </el-form-item>
        </template>
        <el-form-item label="知识点" required>
          <div class="grow">
            <el-select
              v-model="editForm.knowledgeNodeIds"
              multiple
              class="block"
              placeholder="1–3 个（同学科受控树）"
            >
              <el-option-group v-for="cat in knowledgeGroups" :key="cat.id" :label="cat.name">
                <el-option v-for="node in cat.children" :key="node.id" :label="node.name" :value="node.id" />
              </el-option-group>
            </el-select>
            <p class="field-tip">知识点树与面试题库共用；知识点须属于所选阶段所在学科。</p>
          </div>
        </el-form-item>
        <el-form-item label="解析">
          <el-input v-model="editForm.analysis" type="textarea" :rows="2" />
        </el-form-item>
        <el-form-item label="标签">
          <el-input v-model="editForm.tags" maxlength="255" placeholder="自由文本标签，逗号分隔（仅展示）" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submitEdit">{{ editForm.id ? '保存' : '提交审核' }}</el-button>
      </template>
    </el-dialog>

    <!-- 题目详情（A-Q03：含答题统计分子分母） -->
    <el-dialog v-model="detailVisible" :title="detail ? `题目详情 · #${detail.id}` : '题目详情'" width="640px" top="6vh">
      <template v-if="detail">
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="类型">{{ TYPE_LABELS[detail.type] }}</el-descriptions-item>
          <el-descriptions-item label="难度">{{ DIFFICULTY_LABELS[detail.difficulty] }}</el-descriptions-item>
          <el-descriptions-item label="阶段">{{ detail.stageName ?? '--' }}（{{ detail.subjectName ?? '' }}）</el-descriptions-item>
          <el-descriptions-item label="状态">
            <el-tag size="small" :type="statusTagType(detail.status)" effect="light">
              {{ STATUS_LABELS[detail.status] ?? detail.status }}
            </el-tag>
          </el-descriptions-item>
        </el-descriptions>
        <p class="block-label">题干</p>
        <p class="pre-wrap">{{ detail.content }}</p>
        <template v-if="detail.options.length">
          <p class="block-label">选项（正确项已标注）</p>
          <div v-for="option in detail.options" :key="option.key" class="option-row" :class="{ correct: option.isCorrect === 1 }">
            <b>{{ option.key }}.</b> {{ option.text }}
            <el-tag v-if="option.isCorrect === 1" size="small" type="success" effect="light" class="ml8">正确</el-tag>
          </div>
        </template>
        <p v-if="detail.correctAnswer" class="block-label">正确答案</p>
        <p v-if="detail.correctAnswer" class="pre-wrap">{{ detail.correctAnswer }}</p>
        <template v-if="detail.scoringPoints?.length">
          <p class="block-label">得分点</p>
          <ul class="point-list">
            <li v-for="point in detail.scoringPoints" :key="point">{{ point }}</li>
          </ul>
        </template>
        <p v-if="detail.analysis" class="block-label">解析</p>
        <p v-if="detail.analysis" class="pre-wrap muted">{{ detail.analysis }}</p>
        <p v-if="detail.knowledgeNodes.length" class="block-label">知识点</p>
        <div v-if="detail.knowledgeNodes.length" class="row wrap">
          <el-tag v-for="node in detail.knowledgeNodes" :key="node.id" size="small" effect="plain" class="ml8">
            {{ node.parentName ? `${node.parentName} / ${node.name}` : node.name }}
          </el-tag>
        </div>
        <p v-if="detail.rejectReason" class="block-label">驳回原因</p>
        <p v-if="detail.rejectReason" class="pre-wrap reject-text">{{ detail.rejectReason }}</p>
        <p class="block-label">答题统计（默认排除已删学员，11.2 可展开分子分母）</p>
        <p>
          作答 <b>{{ detail.answerStats.answerCount }}</b> 次 · 判对
          <b>{{ detail.answerStats.correctCount }}</b> 次 · 正确率
          <b>{{ detail.answerStats.accuracyRate == null ? '--' : detail.answerStats.accuracyRate + '%' }}</b>
          <span class="muted tiny">（含重复练习）</span>
        </p>
      </template>
    </el-dialog>

    <!-- 审核（A-Q07） -->
    <el-dialog v-model="auditVisible" title="审核题目" width="480px">
      <template v-if="auditTarget">
        <p class="pre-wrap audit-stem">{{ auditTarget.content }}</p>
        <el-radio-group v-model="auditPass" class="mb8">
          <el-radio :value="true">通过（待审核 → 已上架）</el-radio>
          <el-radio :value="false">不通过（待审核 → 已驳回）</el-radio>
        </el-radio-group>
        <el-input
          v-if="auditPass === false"
          v-model="auditRejectReason"
          type="textarea"
          :rows="2"
          maxlength="255"
          placeholder="驳回原因（必填，提交人可见）"
        />
      </template>
      <template #footer>
        <el-button @click="auditVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submitAudit">确认</el-button>
      </template>
    </el-dialog>

    <!-- Excel 导入（A-Q12 / A-Q13 两段式） -->
    <el-dialog v-model="importVisible" title="Excel 批量导入题目" width="680px">
      <div class="import-note">
        <b>两段式导入：</b>① 选择 Excel 文件解析预览（逐行校验）→ ② 确认后<b>单事务全量入库</b>（状态=待审核）。
        表头：题目 / 阶段 / 类型 / 难度 / 选项A~D / 正确答案 / 解析 / 知识点（可选）。
        简答题需在页面录入（页面可填写得分点）。
      </div>
      <input ref="fileInput" type="file" accept=".xlsx,.xls" class="file-input" @change="onFileChange" />
      <div class="row mt12">
        <el-button :icon="Download" @click="downloadTemplate">下载导入模板</el-button>
        <el-button :icon="Upload" :loading="parsing" @click="triggerPick">选择文件并解析预览</el-button>
      </div>
      <template v-if="importPreview">
        <div class="row mt12 summary">
          <span>共 {{ importPreview.totalRows }} 行</span>
          <el-tag size="small" type="success" effect="light">有效 {{ importPreview.validCount }}</el-tag>
          <el-tag size="small" type="danger" effect="light">无效 {{ importPreview.invalidCount }}</el-tag>
        </div>
        <el-table v-if="importPreview.invalidRows.length" :data="importPreview.invalidRows" size="small" class="mt8" max-height="220">
          <el-table-column label="行号" prop="row" width="70" />
          <el-table-column label="字段" prop="field" width="90" />
          <el-table-column label="原因" prop="reason" min-width="220" show-overflow-tooltip />
        </el-table>
        <el-table v-else :data="importPreview.validRows.slice(0, 5)" size="small" class="mt8" max-height="180">
          <el-table-column label="行号" prop="row" width="70" />
          <el-table-column label="题干" prop="content" min-width="200" show-overflow-tooltip />
          <el-table-column label="阶段" prop="stageName" width="120" />
        </el-table>
      </template>
      <template #footer>
        <el-button @click="importVisible = false">取消</el-button>
        <el-button
          type="primary"
          :disabled="!importPreview || importPreview.validCount === 0"
          :loading="importing"
          @click="confirmImport"
        >
          确认导入（{{ importPreview?.validCount ?? 0 }} 道）
        </el-button>
      </template>
    </el-dialog>

    <!-- 批量设知识点（A-K05，覆盖式） -->
    <el-dialog v-model="batchKpVisible" title="批量设知识点（覆盖式）" width="480px">
      <p class="field-tip mb8">
        将为选中的 {{ selection.size }} 道题目<b>覆盖重建</b>知识点关联（1–3 个、同学科、启用状态）。
      </p>
      <el-select v-model="batchKpIds" multiple class="block" placeholder="选择知识点">
        <el-option-group v-for="cat in knowledgeGroups" :key="cat.id" :label="cat.name">
          <el-option v-for="node in cat.children" :key="node.id" :label="node.name" :value="node.id" />
        </el-option-group>
      </el-select>
      <template #footer>
        <el-button @click="batchKpVisible = false">取消</el-button>
        <el-button type="primary" :disabled="batchKpIds.length === 0" :loading="saving" @click="submitBatchKnowledge">
          应用
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Delete, Download, Plus, Upload } from '@element-plus/icons-vue'
import { useUserStore } from '@/store/user'
import {
  auditQuestion,
  batchDeleteQuestions,
  batchQuestionStatus,
  batchSetKnowledge,
  changeQuestionStatus,
  createQuestion,
  deleteQuestion,
  exportQuestions,
  fetchQuestionTemplate,
  getQuestionDetail,
  getQuestionStats,
  importQuestionConfirm,
  importQuestionPreview,
  pageQuestions,
  resubmitQuestion,
  updateQuestion,
} from '@/api/question'
import { listKnowledgeNodes } from '@/api/knowledge'
import { subjectOptions } from '@/api/subject'
import type {
  QuestionDetail,
  QuestionImportPreview,
  QuestionListItem,
  QuestionStats,
} from '@/types/api'
import { formatUtc } from '@/utils/format'

const userStore = useUserStore()
const canAdd = computed(() => userStore.hasPermission('question:add'))
const canEdit = computed(() => userStore.hasPermission('question:edit'))
const canDelete = computed(() => userStore.hasPermission('question:delete'))
const canAudit = computed(() => userStore.hasPermission('question:audit'))
const canImport = computed(() => userStore.hasPermission('question:import'))
const canExport = computed(() => userStore.hasPermission('question:export'))

const TYPE_LABELS: Record<number, string> = { 1: '单选', 2: '多选', 3: '判断', 4: '简答' }
const DIFFICULTY_LABELS: Record<number, string> = { 1: '简单', 2: '中等', 3: '困难' }
const STATUS_LABELS: Record<number, string> = {
  1: '已上架',
  2: '已下架',
  3: '待审核',
  5: '已驳回',
}
const OPTION_KEYS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H']

function statusTagType(status: number): 'success' | 'warning' | 'info' | 'danger' {
  if (status === 1) return 'success'
  if (status === 3) return 'warning'
  if (status === 5) return 'danger'
  return 'info'
}

const loading = ref(false)
const rows = ref<QuestionListItem[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)
const selection = ref(new Set<number>())
const stats = ref<QuestionStats | null>(null)
const subjectList = ref<{ id: number; name: string }[]>([])
/** 全部阶段（含学科分组），一次装载供筛选与表单复用 */
const stageOptions = ref<{ id: number; name: string; subjectId: number; subjectName: string }[]>([])
const knowledgeGroups = ref<{ id: number; name: string; children: { id: number; name: string }[] }[]>([])

const filters = reactive<{
  keyword: string
  subjectId?: number
  stageId?: number
  type?: number
  difficulty?: number
  status?: number
}>({ keyword: '' })

const stageGroups = computed(() => {
  const groups: { label: string; stages: typeof stageOptions.value }[] = []
  const bySubject = new Map<string, typeof stageOptions.value>()
  for (const stage of stageOptions.value) {
    if (filters.subjectId && stage.subjectId !== filters.subjectId) continue
    const label = stage.subjectName ?? '未分组'
    if (!bySubject.has(label)) bySubject.set(label, [])
    bySubject.get(label)!.push(stage)
  }
  for (const [label, stages] of bySubject) groups.push({ label, stages })
  return groups
})

onMounted(async () => {
  await load()
  try {
    subjectList.value = await subjectOptions()
  } catch (error) {
    handleError(error)
  }
  await loadStageOptions()
  await loadKnowledgeGroups()
})

async function load(): Promise<void> {
  loading.value = true
  try {
    const result = await pageQuestions({
      keyword: filters.keyword.trim() || undefined,
      subjectId: filters.subjectId,
      stageId: filters.stageId,
      type: filters.type,
      difficulty: filters.difficulty,
      status: filters.status,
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
    stats.value = await getQuestionStats()
  } catch {
    // 统计卡失败不影响主列表
  }
}

async function loadStageOptions(): Promise<void> {
  // 借课程库列表接口没有阶段列表；阶段随学科卡返回（A-S02），此处用 subjects 接口汇总
  try {
    const { listSubjects } = await import('@/api/subject')
    const subjects = await listSubjects()
    stageOptions.value = subjects.flatMap((subject) =>
      subject.stages.map((stage) => ({
        id: stage.id,
        name: stage.name,
        subjectId: subject.id,
        subjectName: subject.name,
      })),
    )
  } catch {
    // 筛选下拉降级为空
  }
}

async function loadKnowledgeGroups(): Promise<void> {
  try {
    const nodes = await listKnowledgeNodes()
    const groups: typeof knowledgeGroups.value = []
    for (const node of nodes.filter((n) => n.parentId === null)) {
      groups.push({
        id: node.id,
        name: node.name + (node.status === 1 ? '' : '（已停用）'),
        children: nodes
          .filter((child) => child.parentId === node.id)
          .map((child) => ({ id: child.id, name: child.name + (child.status === 1 ? '' : '（已停用）') })),
      })
    }
    knowledgeGroups.value = groups
  } catch {
    // 无 knowledge:view 权限时降级为空
  }
}

function onSubjectChange(): void {
  filters.stageId = undefined
  reload()
}

function reload(): void {
  page.value = 1
  selection.value = new Set()
  load()
}

function onSelectionChange(selected: QuestionListItem[]): void {
  selection.value = new Set(selected.map((row) => row.id))
}

// ===== 详情 =====

const detailVisible = ref(false)
const detail = ref<QuestionDetail | null>(null)

async function openDetail(row: QuestionListItem): Promise<void> {
  detailVisible.value = true
  detail.value = null
  try {
    detail.value = await getQuestionDetail(row.id)
  } catch (error) {
    detailVisible.value = false
    handleError(error)
  }
}

// ===== 新增 / 编辑 =====

const editVisible = ref(false)
const saving = ref(false)
const editForm = reactive<{
  id?: number
  stageId?: number
  type: number
  difficulty: number
  content: string
  options: { key: string; text: string; isCorrect: boolean }[]
  answer: string
  scoringPoints: string[]
  analysis: string
  tags: string
  knowledgeNodeIds: number[]
  version?: number
  status?: number
}>({
  stageId: undefined,
  type: 1,
  difficulty: 2,
  content: '',
  options: defaultOptions(),
  answer: '',
  scoringPoints: [],
  analysis: '',
  tags: '',
  knowledgeNodeIds: [],
})

function defaultOptions() {
  return ['A', 'B', 'C', 'D'].map((key) => ({ key, text: '', isCorrect: false }))
}

async function openEdit(row: QuestionListItem | null): Promise<void> {
  if (row) {
    try {
      const full = await getQuestionDetail(row.id)
      editForm.id = full.id
      editForm.stageId = full.stageId
      editForm.type = full.type
      editForm.difficulty = full.difficulty
      editForm.content = full.content
      editForm.options = full.options.length
        ? full.options.map((opt) => ({ key: opt.key, text: opt.text, isCorrect: opt.isCorrect === 1 }))
        : defaultOptions()
      editForm.answer = full.type === 3 || full.type === 4 ? full.answer ?? '' : ''
      editForm.scoringPoints = full.scoringPoints ? [...full.scoringPoints] : []
      editForm.analysis = full.analysis ?? ''
      editForm.tags = full.tags ?? ''
      editForm.knowledgeNodeIds = full.knowledgeNodes.map((node) => node.id)
      editForm.version = full.version
      editForm.status = full.status
    } catch (error) {
      handleError(error)
      return
    }
  } else {
    editForm.id = undefined
    editForm.stageId = undefined
    editForm.type = 1
    editForm.difficulty = 2
    editForm.content = ''
    editForm.options = defaultOptions()
    editForm.answer = ''
    editForm.scoringPoints = []
    editForm.analysis = ''
    editForm.tags = ''
    editForm.knowledgeNodeIds = []
    editForm.version = undefined
    editForm.status = undefined
  }
  editVisible.value = true
}

function onTypeChange(): void {
  if (editForm.type === 1 || editForm.type === 2) {
    editForm.answer = ''
  }
  if (editForm.type === 1 || editForm.type === 2) {
    // 切换到选择题时恢复默认选项
    if (editForm.options.length === 0) {
      editForm.options = defaultOptions()
    }
  }
}

async function submitEdit(): Promise<void> {
  if (!editForm.stageId) {
    ElMessage.warning('请选择所属阶段')
    return
  }
  if (!editForm.content.trim()) {
    ElMessage.warning('题干不能为空')
    return
  }
  if (editForm.type === 1 || editForm.type === 2) {
    const filled = editForm.options.filter((opt) => opt.text.trim())
    const correct = filled.filter((opt) => opt.isCorrect)
    if (filled.length < 2) {
      ElMessage.warning('选择题至少 2 个非空选项')
      return
    }
    if (editForm.type === 1 && correct.length !== 1) {
      ElMessage.warning('单选题须恰好 1 个正确项')
      return
    }
    if (editForm.type === 2 && correct.length < 2) {
      ElMessage.warning('多选题正确项至少 2 个')
      return
    }
  }
  if (editForm.type === 3 && !editForm.answer) {
    ElMessage.warning('判断题须选择正确答案')
    return
  }
  if (editForm.type === 4) {
    if (!editForm.answer.trim()) {
      ElMessage.warning('简答题须填写参考答案')
      return
    }
    const points = editForm.scoringPoints.filter((p) => p.trim())
    if (points.length < 2) {
      ElMessage.warning('简答题得分点至少 2 个')
      return
    }
  }
  if (editForm.knowledgeNodeIds.length === 0 || editForm.knowledgeNodeIds.length > 3) {
    ElMessage.warning('知识点须为 1–3 个')
    return
  }
  saving.value = true
  try {
    const isChoice = editForm.type === 1 || editForm.type === 2
    const payload = {
      stageId: editForm.stageId,
      type: editForm.type,
      difficulty: editForm.difficulty,
      content: editForm.content.trim(),
      options: isChoice
        ? editForm.options
            .filter((opt) => opt.text.trim())
            .map((opt) => ({ key: opt.key, text: opt.text.trim(), isCorrect: opt.isCorrect }))
        : undefined,
      answer: isChoice ? undefined : editForm.answer.trim() || undefined,
      scoringPoints: editForm.type === 4 ? editForm.scoringPoints.filter((p) => p.trim()) : undefined,
      analysis: editForm.analysis.trim() || undefined,
      tags: editForm.tags.trim() || undefined,
      knowledgeNodeIds: editForm.knowledgeNodeIds,
      version: editForm.version,
    }
    if (editForm.id) {
      await updateQuestion(editForm.id, payload)
      ElMessage.success('已保存（状态保持原状态）')
    } else {
      await createQuestion(payload)
      ElMessage.success('已提交，进入待审核')
    }
    editVisible.value = false
    reload()
  } catch (error) {
    handleError(error)
  } finally {
    saving.value = false
  }
}

// ===== 审核与状态流转 =====

const auditVisible = ref(false)
const auditTarget = ref<QuestionListItem | null>(null)
const auditPass = ref<boolean | undefined>(undefined)
const auditRejectReason = ref('')

function openAudit(row: QuestionListItem): void {
  auditTarget.value = row
  auditPass.value = undefined
  auditRejectReason.value = ''
  auditVisible.value = true
}

async function submitAudit(): Promise<void> {
  if (!auditTarget.value || auditPass.value === undefined) {
    ElMessage.warning('请选择审核结论')
    return
  }
  if (!auditPass.value && !auditRejectReason.value.trim()) {
    ElMessage.warning('驳回原因必填')
    return
  }
  saving.value = true
  try {
    await auditQuestion(auditTarget.value.id, auditPass.value, auditRejectReason.value.trim() || undefined)
    ElMessage.success(auditPass.value ? '已通过并上架' : '已驳回')
    auditVisible.value = false
    reload()
  } catch (error) {
    handleError(error)
  } finally {
    saving.value = false
  }
}

async function onStatusAction(row: QuestionListItem, action: 'on' | 'off'): Promise<void> {
  const verb = action === 'off' ? '下架后不再被练习抽到；历史作答、错题本与统计不受影响。' : '重新上架后进入待审核（结论 108）。'
  try {
    await ElMessageBox.confirm(`${verb}`, action === 'off' ? '下架题目？' : '重新上架？', {
      confirmButtonText: action === 'off' ? '下架' : '上架',
      cancelButtonText: '取消',
      type: 'warning',
    })
  } catch {
    return
  }
  try {
    await changeQuestionStatus(row.id, action)
    ElMessage.success(action === 'off' ? '已下架' : '已重新上架，进入待审核')
    reload()
  } catch (error) {
    handleError(error)
  }
}

async function onResubmit(row: QuestionListItem): Promise<void> {
  try {
    await resubmitQuestion(row.id)
    ElMessage.success('已重新提交，进入待审核')
    reload()
  } catch (error) {
    handleError(error)
  }
}

async function onDelete(row: QuestionListItem): Promise<void> {
  try {
    await ElMessageBox.confirm(
      '删除题目？被作答过的题会被阻断（请改用下架）；未作答题目将逻辑删除。',
      '删除题目',
      { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' },
    )
  } catch {
    return
  }
  try {
    await deleteQuestion(row.id)
    ElMessage.success('已删除')
    reload()
  } catch (error) {
    const err = error as { code?: number; data?: { answerCount?: number }; message?: string }
    if (err.code === 30007) {
      ElMessage.warning(`该题已被作答 ${err.data?.answerCount ?? '若干'} 次，不可删除，请改用「下架」（结论 101）`)
    } else {
      handleError(error)
    }
  }
}

// ===== 批量操作 =====

async function onBatchStatus(action: 'on' | 'off'): Promise<void> {
  if (selection.value.size === 0) {
    ElMessage.warning('请先勾选题目')
    return
  }
  const verb = action === 'off' ? '批量下架' : '批量上架（已下架 → 待审核）'
  try {
    await ElMessageBox.confirm(
      `${verb} ${selection.value.size} 道题目？任一题目状态流转不允许时整体不执行（全量校验）。`,
      verb,
      { confirmButtonText: '确认', cancelButtonText: '取消', type: 'warning' },
    )
  } catch {
    return
  }
  try {
    await batchQuestionStatus([...selection.value], action)
    ElMessage.success(`${verb}成功`)
    reload()
  } catch (error) {
    handleError(error)
  }
}

async function onBatchDelete(): Promise<void> {
  if (selection.value.size === 0) {
    ElMessage.warning('请先勾选题目')
    return
  }
  try {
    await ElMessageBox.confirm(
      `批量删除 ${selection.value.size} 道题目？被作答过的题目会逐条失败（部分成功语义），建议优先使用下架。`,
      '批量删除',
      { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' },
    )
  } catch {
    return
  }
  try {
    const result = await batchDeleteQuestions([...selection.value])
    const skipText = result.skipped.map((item) => `#${item.id} ${item.reason}`).join('；')
    ElMessage({
      type: result.skipped.length ? 'warning' : 'success',
      message: `已删除 ${result.success} 道${skipText ? `；阻断：${skipText}` : ''}`,
      duration: 5000,
    })
    reload()
  } catch (error) {
    handleError(error)
  }
}

// ===== 批量设知识点（A-K05） =====

const batchKpVisible = ref(false)
const batchKpIds = ref<number[]>([])

function openBatchKnowledge(): void {
  if (selection.value.size === 0) {
    ElMessage.warning('请先勾选题目')
    return
  }
  batchKpIds.value = []
  batchKpVisible.value = true
}

async function submitBatchKnowledge(): Promise<void> {
  if (batchKpIds.value.length === 0 || batchKpIds.value.length > 3) {
    ElMessage.warning('知识点须为 1–3 个')
    return
  }
  saving.value = true
  try {
    await batchSetKnowledge([...selection.value], batchKpIds.value)
    ElMessage.success(`已为 ${selection.value.size} 道题目覆盖设置知识点`)
    batchKpVisible.value = false
  } catch (error) {
    handleError(error)
  } finally {
    saving.value = false
  }
}

// ===== 导入导出 =====

const importVisible = ref(false)
const importPreview = ref<QuestionImportPreview | null>(null)
const parsing = ref(false)
const importing = ref(false)
const exporting = ref(false)
const fileInput = ref<HTMLInputElement | null>(null)

function triggerPick(): void {
  fileInput.value?.click()
}

async function onFileChange(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  parsing.value = true
  importPreview.value = null
  try {
    importPreview.value = await importQuestionPreview(file)
  } catch (error) {
    handleError(error)
  } finally {
    parsing.value = false
  }
}

async function confirmImport(): Promise<void> {
  if (!importPreview.value) return
  importing.value = true
  try {
    const count = await importQuestionConfirm(importPreview.value.previewToken)
    ElMessage.success(`已导入 ${count} 道题目（待审核）`)
    importVisible.value = false
    importPreview.value = null
    reload()
  } catch (error) {
    handleError(error)
  } finally {
    importing.value = false
  }
}

async function downloadTemplate(): Promise<void> {
  try {
    const blob = await fetchQuestionTemplate()
    saveBlob(blob, '题库导入模板.xlsx')
  } catch (error) {
    handleError(error)
  }
}

async function onExport(): Promise<void> {
  exporting.value = true
  try {
    const blob = await exportQuestions({
      keyword: filters.keyword.trim() || undefined,
      subjectId: filters.subjectId,
      stageId: filters.stageId,
      type: filters.type,
      difficulty: filters.difficulty,
      status: filters.status,
    })
    const stamp = new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '')
    saveBlob(blob, `题库导出_${stamp}.xlsx`)
  } catch (error) {
    handleError(error)
  } finally {
    exporting.value = false
  }
}

function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

// ===== 错误提示 =====

function handleError(error: unknown): void {
  const err = error as { code?: number; message?: string; fieldErrors?: Record<string, string> }
  if (err.code === 30006) {
    ElMessage.error(err.message ?? '状态流转不允许（30006）')
    return
  }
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
  grid-template-columns: repeat(7, 1fr);
  gap: 10px;
}
.stat-card {
  background: var(--card);
  border-radius: var(--radius);
  box-shadow: 0 1px 3px rgba(28, 40, 80, 0.05);
  padding: 12px 14px;
  text-align: center;
}
.stat-value {
  font-size: 22px;
  font-weight: 800;
  color: var(--primary-deep);
}
.stat-value.ok {
  color: #16a34a;
}
.stat-value.warn {
  color: #d97706;
}
.stat-label {
  font-size: 12px;
  color: var(--muted);
  margin-top: 2px;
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
.toolbar {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}
.toolbar .kw {
  width: 200px;
}
.toolbar .sel {
  width: 130px;
}
.grow {
  flex: 1;
}
.row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.wrap {
  flex-wrap: wrap;
}
.between {
  justify-content: space-between;
}
.stem {
  cursor: pointer;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.stem:hover {
  color: var(--primary);
}
.reject-dot {
  color: var(--bad);
  font-weight: 800;
  margin-left: 4px;
  cursor: help;
}
.muted {
  color: var(--muted);
}
.tiny {
  font-size: 11px;
}
.small {
  font-size: 12px;
}
.ml8 {
  margin-left: 8px;
}
.mb8 {
  margin-bottom: 8px;
}
.mt8 {
  margin-top: 8px;
}
.mt12 {
  margin-top: 12px;
}
.pager {
  display: flex;
  justify-content: flex-end;
  margin-top: 14px;
}
.block {
  width: 100%;
}
.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
}
.field-tip {
  color: var(--muted);
  font-size: 12px;
  line-height: 1.6;
  margin: 4px 0 0;
}
.block-label {
  font-weight: 600;
  font-size: 13px;
  margin: 14px 0 6px;
}
.pre-wrap {
  white-space: pre-wrap;
  font-size: 13px;
  line-height: 1.7;
  margin: 0;
}
.option-row {
  padding: 5px 10px;
  border-radius: 8px;
  font-size: 13px;
  background: #f8fafc;
  margin-bottom: 6px;
}
.option-row.correct {
  background: #f0fdf4;
}
.point-list {
  margin: 0;
  padding-left: 18px;
  font-size: 13px;
  line-height: 1.8;
  color: var(--muted);
}
.reject-text {
  color: var(--bad);
}
.audit-stem {
  background: #f8fafc;
  border-radius: 10px;
  padding: 10px 14px;
  margin-bottom: 12px;
}
.import-note {
  background: var(--primary-soft);
  border-radius: 10px;
  padding: 10px 14px;
  font-size: 13px;
  color: var(--primary-deep);
  line-height: 1.7;
}
.file-input {
  display: none;
}
.summary {
  font-size: 13px;
  color: var(--muted);
}
</style>
