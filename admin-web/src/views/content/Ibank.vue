<template>
  <div class="page">
    <div class="card">
      <!-- 筛选工具条（A-I01） -->
      <div class="toolbar">
        <el-input
          v-model="filters.keyword"
          class="kw"
          placeholder="搜索题干"
          clearable
          @keyup.enter="reload"
          @clear="reload"
        />
        <el-select v-model="filters.subjectId" class="sel" placeholder="全部方向" clearable @change="reload">
          <el-option v-for="s in subjectList" :key="s.id" :label="s.name" :value="s.id" />
        </el-select>
        <el-select v-model="filters.topic" class="sel" placeholder="全部主题" clearable @change="reload">
          <el-option v-for="option in topicOptions" :key="String(option.id)" :label="option.name" :value="option.name" />
        </el-select>
        <el-select v-model="filters.difficulty" class="sel" placeholder="全部难度" clearable @change="reload">
          <el-option v-for="(label, value) in DIFFICULTY_LABELS" :key="value" :label="label" :value="value" />
        </el-select>
        <el-select v-model="filters.status" class="sel" placeholder="全部状态" clearable @change="reload">
          <el-option label="启用" :value="1" />
          <el-option label="停用" :value="2" />
        </el-select>
        <span class="grow" />
        <el-button :icon="Setting" @click="openTopics">主题词表</el-button>
        <el-button v-if="canUpload" :icon="Upload" @click="mdVisible = true">Markdown 导入</el-button>
        <el-button v-if="canUpload" :icon="Upload" @click="excelVisible = true">Excel 导入</el-button>
        <el-button v-if="canEdit" :icon="Download" :loading="exporting" @click="onExport">导出</el-button>
        <el-button v-if="canUpload" type="primary" :icon="Plus" @click="openEdit(null)">录入题目</el-button>
      </div>

      <!-- 批量操作条（A-I16） -->
      <div v-if="canDelete" class="batch-bar" :class="{ show: selection.size > 0 }">
        <span>已选择 {{ selection.size }} 道面试题</span>
        <el-button size="small" type="danger" plain @click="onBatchDelete">批量删除</el-button>
      </div>

      <!-- 列表（A-I01） -->
      <el-table :data="rows" v-loading="loading" empty-text="没有匹配的面试题" @selection-change="onSelectionChange">
        <el-table-column v-if="canDelete" type="selection" width="42" />
        <el-table-column label="题目" min-width="280">
          <template #default="{ row }">
            <b class="stem" @click="openDetail(row)">{{ row.content }}</b>
          </template>
        </el-table-column>
        <el-table-column label="来源" width="110">
          <template #default="{ row }">
            <el-tag size="small" effect="plain">{{ SOURCE_LABELS[row.sourceType] ?? row.sourceType }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="难度" width="70">
          <template #default="{ row }">{{ DIFFICULTY_LABELS[row.difficulty] }}</template>
        </el-table-column>
        <el-table-column label="主题" width="120">
          <template #default="{ row }">
            <el-tag size="small" :type="row.topic ? (row.offListTopic ? 'warning' : 'primary') : 'info'" effect="light">
              {{ row.topic ?? '未分类' }}
              <span v-if="row.offListTopic" title="词表外主题">*</span>
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="知识点" min-width="140">
          <template #default="{ row }">
            <span class="muted small">{{ row.knowledgeNodes.join('、') || '--' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="启用" width="80">
          <template #default="{ row }">
            <el-switch
              :model-value="row.status === 1"
              :disabled="!canEdit"
              size="small"
              @change="(value: string | number | boolean) => onToggle(row, Boolean(value))"
            />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="openDetail(row)">详情</el-button>
            <el-button v-if="canEdit" link type="primary" size="small" @click="openEdit(row)">编辑</el-button>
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

    <!-- 录入 / 编辑题目（A-I03 / A-I04） -->
    <el-dialog v-model="editVisible" :title="editForm.id ? `编辑面试题 · #${editForm.id}` : '录入面试题'" width="640px" top="6vh">
      <el-form label-width="90px">
        <div class="form-grid">
          <el-form-item label="面试方向" required>
            <el-select v-model="editForm.subjectId" class="block" placeholder="选择学科">
              <el-option v-for="s in subjectList" :key="s.id" :label="s.name" :value="s.id" />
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
        <el-form-item label="参考答案">
          <el-input v-model="editForm.referenceAnswer" type="textarea" :rows="4" placeholder="可留空" />
        </el-form-item>
        <el-form-item label="得分点">
          <div class="grow">
            <div v-for="(point, index) in editForm.scoringPoints" :key="index" class="row mb8">
              <el-input v-model="editForm.scoringPoints[index]" placeholder="得分点描述（AI 判分依赖）" />
              <el-button :icon="Delete" circle size="small" @click="editForm.scoringPoints.splice(index, 1)" />
            </div>
            <el-button size="small" :icon="Plus" @click="editForm.scoringPoints.push('')">添加得分点</el-button>
          </div>
        </el-form-item>
        <div class="form-grid">
          <el-form-item label="主题">
            <el-select v-model="editForm.topic" class="block" clearable placeholder="未分类">
              <el-option v-for="option in topicOptions" :key="String(option.id)" :label="option.name" :value="option.name" />
            </el-select>
          </el-form-item>
          <el-form-item label="知识点">
            <el-select v-model="editForm.knowledgeNodeIds" multiple class="block" placeholder="1–3 个（同学科）">
              <el-option-group v-for="cat in knowledgeGroups" :key="cat.id" :label="cat.name">
                <el-option v-for="node in cat.children" :key="node.id" :label="node.name" :value="node.id" />
              </el-option-group>
            </el-select>
          </el-form-item>
        </div>
        <el-form-item label="标签">
          <el-input v-model="editForm.tags" maxlength="255" placeholder="自由文本标签，逗号分隔（仅展示）" />
        </el-form-item>
      </el-form>
      <p class="field-tip">面试题不参与审核流，录入即启用；停用后不参与抽题、不影响历史场次。</p>
      <template #footer>
        <el-button @click="editVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submitEdit">保存</el-button>
      </template>
    </el-dialog>

    <!-- 详情（A-I02） -->
    <el-dialog v-model="detailVisible" :title="detail ? `面试题详情 · #${detail.id}` : '面试题详情'" width="620px" top="6vh">
      <template v-if="detail">
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="方向">{{ detail.subjectName ?? '--' }}</el-descriptions-item>
          <el-descriptions-item label="难度">{{ DIFFICULTY_LABELS[detail.difficulty] }}</el-descriptions-item>
          <el-descriptions-item label="主题">
            {{ detail.topic ?? '未分类' }}
            <span v-if="detail.offListTopic" class="muted tiny">（词表外）</span>
          </el-descriptions-item>
          <el-descriptions-item label="来源">{{ SOURCE_LABELS[detail.sourceType] ?? detail.sourceType }}
            <span v-if="detail.sourceDocName" class="muted tiny">（{{ detail.sourceDocName }}）</span>
          </el-descriptions-item>
          <el-descriptions-item label="状态">{{ detail.status === 1 ? '启用' : '停用' }}</el-descriptions-item>
          <el-descriptions-item label="标签">{{ detail.tags ?? '--' }}</el-descriptions-item>
        </el-descriptions>
        <p class="block-label">题干</p>
        <p class="pre-wrap">{{ detail.content }}</p>
        <p class="block-label">参考答案</p>
        <p class="pre-wrap muted">{{ detail.referenceAnswer ?? '（未填写）' }}</p>
        <template v-if="detail.scoringPoints?.length">
          <p class="block-label">得分点</p>
          <ul class="point-list">
            <li v-for="point in detail.scoringPoints" :key="point">{{ point }}</li>
          </ul>
        </template>
        <p v-if="detail.knowledgeNodes.length" class="block-label">知识点</p>
        <div v-if="detail.knowledgeNodes.length" class="row wrap">
          <el-tag v-for="node in detail.knowledgeNodes" :key="node.id" size="small" effect="plain">
            {{ node.parentName ? `${node.parentName} / ${node.name}` : node.name }}
          </el-tag>
        </div>
      </template>
    </el-dialog>

    <!-- Markdown 导入（A-I07 / A-I08） -->
    <el-dialog v-model="mdVisible" title="Markdown 导入 · 面试题库" width="680px">
      <div class="import-note">
        选择 .md 文件，按 <b># ~ ### 标题切题</b>：标题为题干、正文为参考答案。解析预览后统一指定方向 /
        主题 / 难度 / 知识点批量入库；单次最多 500 道。
      </div>
      <input ref="mdInput" type="file" accept=".md,text/markdown" class="file-input" @change="onMdFileChange" />
      <div class="row mt12">
        <el-button :icon="Upload" :loading="parsing" @click="mdInput?.click()">选择 .md 文件解析预览</el-button>
      </div>
      <template v-if="mdPreview">
        <div class="mt12 summary">
          「{{ mdPreview.fileName }}」 · {{ formatSize(mdPreview.fileSize) }} · 共
          <b>{{ mdPreview.parsedCount }}</b> 道（前 3 道样例及行号）
        </div>
        <el-table :data="mdPreview.samples" size="small" class="mt8" max-height="180">
          <el-table-column label="行号" prop="row" width="70" />
          <el-table-column label="题干（标题）" prop="content" min-width="200" show-overflow-tooltip />
          <el-table-column label="参考答案（正文摘要）" prop="referenceAnswer" min-width="220" show-overflow-tooltip />
        </el-table>
        <div class="form-grid mt12">
          <el-form-item label="统一方向" label-width="90px" required>
            <el-select v-model="mdForm.subjectId" class="block" placeholder="选择学科">
              <el-option v-for="s in subjectList" :key="s.id" :label="s.name" :value="s.id" />
            </el-select>
          </el-form-item>
          <el-form-item label="统一主题" label-width="90px">
            <el-select v-model="mdForm.topic" class="block" clearable placeholder="未分类">
              <el-option v-for="option in topicOptions" :key="String(option.id)" :label="option.name" :value="option.name" />
            </el-select>
          </el-form-item>
          <el-form-item label="统一难度" label-width="90px">
            <el-select v-model="mdForm.difficulty">
              <el-option v-for="(label, value) in DIFFICULTY_LABELS" :key="value" :label="label" :value="value" />
            </el-select>
          </el-form-item>
          <el-form-item label="统一知识点" label-width="90px">
            <el-select v-model="mdForm.knowledgeNodeIds" multiple class="block" placeholder="不指定">
              <el-option-group v-for="cat in knowledgeGroups" :key="cat.id" :label="cat.name">
                <el-option v-for="node in cat.children" :key="node.id" :label="node.name" :value="node.id" />
              </el-option-group>
            </el-select>
          </el-form-item>
        </div>
      </template>
      <template #footer>
        <el-button @click="mdVisible = false">取消</el-button>
        <el-button
          type="primary"
          :disabled="!mdPreview"
          :loading="importing"
          @click="submitMarkdown"
        >
          确认入库（{{ mdPreview?.parsedCount ?? 0 }} 道）
        </el-button>
      </template>
    </el-dialog>

    <!-- Excel 导入（A-I09 / A-I10） -->
    <el-dialog v-model="excelVisible" title="Excel 导入 · 面试题库" width="680px">
      <div class="import-note">
        表头：方向 / 题干 / 参考答案 / 得分点 / 知识点 / 主题 / 难度 / 标签（逐行归类，行级校验 30005）。
        单次最多 500 行。
      </div>
      <input ref="excelInput" type="file" accept=".xlsx,.xls" class="file-input" @change="onExcelFileChange" />
      <div class="row mt12">
        <el-button :icon="Upload" :loading="parsing" @click="excelInput?.click()">选择文件并解析预览</el-button>
      </div>
      <template v-if="excelPreview">
        <div class="row mt12 summary">
          <span>共 {{ excelPreview.totalRows }} 行</span>
          <el-tag size="small" type="success" effect="light">有效 {{ excelPreview.validCount }}</el-tag>
          <el-tag size="small" type="danger" effect="light">无效 {{ excelPreview.invalidCount }}</el-tag>
        </div>
        <el-table v-if="excelPreview.invalidRows.length" :data="excelPreview.invalidRows" size="small" class="mt8" max-height="220">
          <el-table-column label="行号" prop="row" width="70" />
          <el-table-column label="字段" prop="field" width="90" />
          <el-table-column label="原因" prop="reason" min-width="220" show-overflow-tooltip />
        </el-table>
      </template>
      <template #footer>
        <el-button @click="excelVisible = false">取消</el-button>
        <el-button
          type="primary"
          :disabled="!excelPreview || excelPreview.validCount === 0"
          :loading="importing"
          @click="submitExcel"
        >
          确认入库（{{ excelPreview?.validCount ?? 0 }} 道）
        </el-button>
      </template>
    </el-dialog>

    <!-- 主题词表管理（A-I12~A-I14） -->
    <el-dialog v-model="topicsVisible" title="面试主题词表（topic）" width="620px">
      <p class="field-tip">词表用于面试题归类检索；弱项推荐只走知识点树，不走 topic。词表外主题在列表中以 * 标注。</p>
      <div class="row mt8">
        <el-input v-model="newTopicName" class="grow" maxlength="50" placeholder="新主题名称" @keyup.enter="submitNewTopic" />
        <el-button type="primary" :icon="Plus" :loading="saving" @click="submitNewTopic">新增主题</el-button>
      </div>
      <el-table :data="topics" size="small" class="mt12" v-loading="topicsLoading" empty-text="词表为空">
        <el-table-column label="主题名称" min-width="160">
          <template #default="{ row }">{{ row.name }}</template>
        </el-table-column>
        <el-table-column label="题目数" width="90">
          <template #default="{ row }">{{ row.questionCount }}</template>
        </el-table-column>
        <el-table-column label="操作" width="150">
          <template #default="{ row }">
            <el-button v-if="canUpload" link type="primary" size="small" @click="openTopicEdit(row)">编辑</el-button>
            <el-button v-if="canDelete" link type="danger" size="small" @click="onTopicDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <el-pagination
        v-model:current-page="topicPage"
        :page-size="topicPageSize"
        :total="topicTotal"
        layout="prev, pager, next"
        small
        class="mt8"
        @current-change="loadTopics"
      />
    </el-dialog>

    <!-- 词表编辑 -->
    <el-dialog v-model="topicEditVisible" title="编辑主题" width="380px" append-to-body>
      <el-input v-model="topicEditName" maxlength="50" placeholder="主题名称" @keyup.enter="submitTopicEdit" />
      <p class="field-tip mt8">改名将同步迁移既有题目的归类，避免变成词表外主题。</p>
      <template #footer>
        <el-button @click="topicEditVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submitTopicEdit">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Delete, Download, Plus, Setting, Upload } from '@element-plus/icons-vue'
import { useUserStore } from '@/store/user'
import {
  batchDeleteInterviewQuestions,
  createInterviewQuestion,
  createInterviewTopic,
  deleteInterviewQuestion,
  deleteInterviewTopic,
  exportInterviewQuestions,
  getInterviewQuestionDetail,
  importExcelConfirm,
  importExcelPreview,
  importMarkdownConfirm,
  importMarkdownPreview,
  interviewTopicOptions,
  pageInterviewQuestions,
  pageInterviewTopics,
  updateInterviewQuestion,
  updateInterviewQuestionStatus,
  updateInterviewTopic,
} from '@/api/interviewbank'
import { listKnowledgeNodes } from '@/api/knowledge'
import { subjectOptions } from '@/api/subject'
import type {
  InterviewImportPreview,
  InterviewQuestionDetail,
  InterviewQuestionListItem,
  TopicItem,
  TopicOption,
} from '@/types/api'

const userStore = useUserStore()
const canUpload = computed(() => userStore.hasPermission('interview_bank:upload'))
const canEdit = computed(() => userStore.hasPermission('interview_bank:edit'))
const canDelete = computed(() => userStore.hasPermission('interview_bank:delete'))

const DIFFICULTY_LABELS: Record<number, string> = { 1: '简单', 2: '中等', 3: '困难' }
const SOURCE_LABELS: Record<number, string> = {
  1: '手工录入',
  2: 'Markdown 导入',
  3: 'Excel 导入',
  4: '知识库解析',
}

const loading = ref(false)
const rows = ref<InterviewQuestionListItem[]>([])
const selection = ref(new Set<number>())
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)
const subjectList = ref<{ id: number; name: string }[]>([])
const topicOptions = ref<TopicOption[]>([])
const knowledgeGroups = ref<{ id: number; name: string; children: { id: number; name: string }[] }[]>([])
const filters = reactive<{
  keyword: string
  subjectId?: number
  topic?: string
  difficulty?: number
  status?: number
}>({ keyword: '' })

onMounted(async () => {
  await load()
  try {
    subjectList.value = await subjectOptions()
  } catch (error) {
    handleError(error)
  }
  await loadTopicOptions()
  await loadKnowledgeGroups()
})

async function load(): Promise<void> {
  loading.value = true
  try {
    const result = await pageInterviewQuestions({
      keyword: filters.keyword.trim() || undefined,
      subjectId: filters.subjectId,
      topic: filters.topic,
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
}

async function loadTopicOptions(): Promise<void> {
  try {
    topicOptions.value = await interviewTopicOptions()
  } catch {
    // 降级为空
  }
}

async function loadKnowledgeGroups(): Promise<void> {
  try {
    const nodes = await listKnowledgeNodes()
    const groups: typeof knowledgeGroups.value = []
    for (const node of nodes.filter((n) => n.parentId === null && n.status === 1)) {
      groups.push({
        id: node.id,
        name: node.name,
        children: nodes
          .filter((child) => child.parentId === node.id && child.status === 1)
          .map((child) => ({ id: child.id, name: child.name })),
      })
    }
    knowledgeGroups.value = groups
  } catch {
    // 无 knowledge:view 权限时降级为空
  }
}

function reload(): void {
  page.value = 1
  load()
}

function formatSize(bytes: number): string {
  return bytes >= 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${bytes} B`
}

// ===== 详情 =====

const detailVisible = ref(false)
const detail = ref<InterviewQuestionDetail | null>(null)

async function openDetail(row: InterviewQuestionListItem): Promise<void> {
  detailVisible.value = true
  detail.value = null
  try {
    detail.value = await getInterviewQuestionDetail(row.id)
  } catch (error) {
    detailVisible.value = false
    handleError(error)
  }
}

// ===== 录入 / 编辑 =====

const editVisible = ref(false)
const saving = ref(false)
const editForm = reactive<{
  id?: number
  subjectId?: number
  content: string
  referenceAnswer: string
  scoringPoints: string[]
  knowledgeNodeIds: number[]
  topic?: string
  difficulty: number
  tags: string
  version?: number
}>({
  subjectId: undefined,
  content: '',
  referenceAnswer: '',
  scoringPoints: [],
  knowledgeNodeIds: [],
  topic: undefined,
  difficulty: 2,
  tags: '',
})

async function openEdit(row: InterviewQuestionListItem | null): Promise<void> {
  if (row) {
    try {
      const full = await getInterviewQuestionDetail(row.id)
      editForm.id = full.id
      editForm.subjectId = full.subjectId
      editForm.content = full.content
      editForm.referenceAnswer = full.referenceAnswer ?? ''
      editForm.scoringPoints = full.scoringPoints ? [...full.scoringPoints] : []
      editForm.knowledgeNodeIds = full.knowledgeNodes.map((node) => node.id)
      editForm.topic = full.topic ?? undefined
      editForm.difficulty = full.difficulty
      editForm.tags = full.tags ?? ''
      editForm.version = full.version
    } catch (error) {
      handleError(error)
      return
    }
  } else {
    editForm.id = undefined
    editForm.subjectId = undefined
    editForm.content = ''
    editForm.referenceAnswer = ''
    editForm.scoringPoints = []
    editForm.knowledgeNodeIds = []
    editForm.topic = undefined
    editForm.difficulty = 2
    editForm.tags = ''
    editForm.version = undefined
  }
  editVisible.value = true
}

async function submitEdit(): Promise<void> {
  if (!editForm.subjectId) {
    ElMessage.warning('请选择面试方向')
    return
  }
  if (!editForm.content.trim()) {
    ElMessage.warning('题干不能为空')
    return
  }
  saving.value = true
  try {
    const payload = {
      subjectId: editForm.subjectId,
      content: editForm.content.trim(),
      referenceAnswer: editForm.referenceAnswer.trim() || undefined,
      scoringPoints: editForm.scoringPoints.filter((p) => p.trim()),
      knowledgeNodeIds: editForm.knowledgeNodeIds,
      topic: editForm.topic,
      difficulty: editForm.difficulty,
      tags: editForm.tags.trim() || undefined,
      version: editForm.version,
    }
    if (editForm.id) {
      await updateInterviewQuestion(editForm.id, payload)
      ElMessage.success('已保存')
    } else {
      await createInterviewQuestion(payload)
      ElMessage.success('已录入（启用状态）')
    }
    editVisible.value = false
    reload()
  } catch (error) {
    handleError(error)
  } finally {
    saving.value = false
  }
}

// ===== 启停 / 删除 =====

function onSelectionChange(selected: InterviewQuestionListItem[]): void {
  selection.value = new Set(selected.map((row) => row.id))
}

async function onBatchDelete(): Promise<void> {
  if (selection.value.size === 0) {
    ElMessage.warning('请先勾选面试题')
    return
  }
  try {
    await ElMessageBox.confirm(
      `批量删除选中的 ${selection.value.size} 道面试题？逻辑删除后历史面试场次与报告不受影响。`,
      '批量删除',
      { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' },
    )
  } catch {
    return
  }
  try {
    const result = await batchDeleteInterviewQuestions([...selection.value])
    const skipText = result.skipped.map((item) => `#${item.id} ${item.reason}`).join('；')
    ElMessage({
      type: result.skipped.length ? 'warning' : 'success',
      message: `已删除 ${result.success} 道${skipText ? `；跳过：${skipText}` : ''}`,
      duration: 5000,
    })
    reload()
  } catch (error) {
    handleError(error)
  }
}

async function onToggle(row: InterviewQuestionListItem, enabled: boolean): Promise<void> {
  try {
    await updateInterviewQuestionStatus(row.id, enabled ? 1 : 2)
    ElMessage.success(enabled ? '已启用' : '已停用（不参与抽题，历史不受影响）')
  } catch (error) {
    handleError(error)
  }
  load()
}

async function onDelete(row: InterviewQuestionListItem): Promise<void> {
  try {
    await ElMessageBox.confirm(
      '删除该面试题？逻辑删除后历史面试场次与报告不受影响（逐题评分存快照）。',
      '删除面试题',
      { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' },
    )
  } catch {
    return
  }
  try {
    await deleteInterviewQuestion(row.id)
    ElMessage.success('已删除')
    reload()
  } catch (error) {
    handleError(error)
  }
}

// ===== Markdown 导入（A-I07/A-I08） =====

const mdVisible = ref(false)
const mdPreview = ref<InterviewImportPreview | null>(null)
const parsing = ref(false)
const importing = ref(false)
const mdInput = ref<HTMLInputElement | null>(null)
const mdForm = reactive<{
  subjectId?: number
  topic?: string
  difficulty: number
  knowledgeNodeIds: number[]
}>({ topic: undefined, difficulty: 2, knowledgeNodeIds: [] })

async function onMdFileChange(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  parsing.value = true
  mdPreview.value = null
  try {
    mdPreview.value = await importMarkdownPreview(file)
  } catch (error) {
    handleError(error)
  } finally {
    parsing.value = false
  }
}

async function submitMarkdown(): Promise<void> {
  if (!mdPreview.value) return
  if (!mdForm.subjectId) {
    ElMessage.warning('请选择统一方向（面试题须归属学科）')
    return
  }
  importing.value = true
  try {
    const count = await importMarkdownConfirm({
      previewToken: mdPreview.value.previewToken,
      subjectId: mdForm.subjectId,
      topic: mdForm.topic,
      difficulty: mdForm.difficulty,
      knowledgeNodeIds: mdForm.knowledgeNodeIds,
    })
    ElMessage.success(`已入库 ${count} 道（来源：Markdown 导入）`)
    mdVisible.value = false
    mdPreview.value = null
    reload()
  } catch (error) {
    handleError(error)
  } finally {
    importing.value = false
  }
}

// ===== Excel 导入（A-I09/A-I10） =====

const excelVisible = ref(false)
const excelPreview = ref<{ totalRows: number; validCount: number; invalidCount: number; invalidRows: { row: number; field: string; reason: string }[]; previewToken: string } | null>(null)
const excelInput = ref<HTMLInputElement | null>(null)

async function onExcelFileChange(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  parsing.value = true
  excelPreview.value = null
  try {
    excelPreview.value = await importExcelPreview(file)
  } catch (error) {
    handleError(error)
  } finally {
    parsing.value = false
  }
}

async function submitExcel(): Promise<void> {
  if (!excelPreview.value) return
  importing.value = true
  try {
    const count = await importExcelConfirm({ previewToken: excelPreview.value.previewToken })
    ElMessage.success(`已入库 ${count} 道（来源：Excel 导入）`)
    excelVisible.value = false
    excelPreview.value = null
    reload()
  } catch (error) {
    handleError(error)
  } finally {
    importing.value = false
  }
}

// ===== 导出（A-I11） =====

const exporting = ref(false)

async function onExport(): Promise<void> {
  exporting.value = true
  try {
    const blob = await exportInterviewQuestions({
      keyword: filters.keyword.trim() || undefined,
      subjectId: filters.subjectId,
      topic: filters.topic,
      difficulty: filters.difficulty,
      status: filters.status,
    })
    const stamp = new Date().toISOString().slice(0, 19).replace(/[-:T]/g, '')
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `面试题库导出_${stamp}.xlsx`
    link.click()
    URL.revokeObjectURL(url)
  } catch (error) {
    handleError(error)
  } finally {
    exporting.value = false
  }
}

// ===== 主题词表（A-I12~A-I14） =====

const topicsVisible = ref(false)
const topics = ref<TopicItem[]>([])
const topicsLoading = ref(false)
const topicPage = ref(1)
const topicPageSize = 10
const topicTotal = ref(0)
const newTopicName = ref('')
const topicEditVisible = ref(false)
const topicEditId = ref<number | null>(null)
const topicEditName = ref('')

async function openTopics(): Promise<void> {
  topicsVisible.value = true
  await loadTopics()
}

async function loadTopics(): Promise<void> {
  topicsLoading.value = true
  try {
    const result = await pageInterviewTopics({ page: topicPage.value, pageSize: topicPageSize })
    topics.value = result.list
    topicTotal.value = result.total
  } catch (error) {
    handleError(error)
  } finally {
    topicsLoading.value = false
  }
}

async function submitNewTopic(): Promise<void> {
  if (!newTopicName.value.trim()) {
    ElMessage.warning('请输入主题名称')
    return
  }
  saving.value = true
  try {
    await createInterviewTopic({ name: newTopicName.value.trim() })
    ElMessage.success('已新增主题')
    newTopicName.value = ''
    await loadTopics()
    await loadTopicOptions()
  } catch (error) {
    handleError(error)
  } finally {
    saving.value = false
  }
}

function openTopicEdit(topic: TopicItem): void {
  topicEditId.value = topic.id
  topicEditName.value = topic.name
  topicEditVisible.value = true
}

async function submitTopicEdit(): Promise<void> {
  if (!topicEditId.value || !topicEditName.value.trim()) {
    ElMessage.warning('请输入主题名称')
    return
  }
  saving.value = true
  try {
    await updateInterviewTopic(topicEditId.value, { name: topicEditName.value.trim() })
    ElMessage.success('已保存（既有题目归类已同步迁移）')
    topicEditVisible.value = false
    await loadTopics()
    await loadTopicOptions()
    reload()
  } catch (error) {
    handleError(error)
  } finally {
    saving.value = false
  }
}

async function onTopicDelete(topic: TopicItem): Promise<void> {
  try {
    await ElMessageBox.confirm(`删除主题「${topic.name}」？下有题目引用时删除将被阻断（防归类丢失）。`, '删除主题', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning',
    })
  } catch {
    return
  }
  try {
    await deleteInterviewTopic(topic.id)
    ElMessage.success('已删除')
    await loadTopics()
    await loadTopicOptions()
  } catch (error) {
    const err = error as { code?: number; data?: { questionCount?: number }; message?: string }
    if (err.code === 30007) {
      ElMessage.warning(`主题「${topic.name}」下有 ${err.data?.questionCount ?? '若干'} 道题目，删除被阻断`)
    } else {
      handleError(error)
    }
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
.card {
  background: var(--card);
  border-radius: var(--radius);
  box-shadow: 0 1px 3px rgba(28, 40, 80, 0.05);
  padding: 16px;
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
.muted {
  color: var(--muted);
}
.tiny {
  font-size: 11px;
}
.small {
  font-size: 12px;
}
.pager {
  display: flex;
  justify-content: flex-end;
  margin-top: 14px;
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
.form-grid {
  display: grid;
  grid-template-columns: 1fr 1fr;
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
.point-list {
  margin: 0;
  padding-left: 18px;
  font-size: 13px;
  line-height: 1.8;
  color: var(--muted);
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
.mt8 {
  margin-top: 8px;
}
.mt12 {
  margin-top: 12px;
}
.mb8 {
  margin-bottom: 8px;
}
</style>
