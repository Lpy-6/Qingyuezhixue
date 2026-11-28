<template>
  <div class="page">
    <div class="card">
      <div class="toolbar">
        <el-select v-model="filters.subjectId" class="sel" placeholder="全部学科" clearable @change="reload">
          <el-option v-for="s in subjectList" :key="s.id" :label="s.name" :value="s.id" />
        </el-select>
        <span class="muted small">每方向至少 1 套启用模板（结论 10）；权重合计不限，抽题/打分时系统归一化。</span>
        <span class="grow" />
        <el-button v-if="canAdd" type="primary" :icon="Plus" @click="openEdit(null)">新增模板</el-button>
      </div>

      <!-- 模板列表（A-TP01） -->
      <el-table :data="rows" v-loading="loading" empty-text="暂无面试模板，请先新增">
        <el-table-column prop="id" label="ID" width="64" />
        <el-table-column label="模板名称" min-width="180">
          <template #default="{ row }"><b>{{ row.name }}</b></template>
        </el-table-column>
        <el-table-column label="关联学科" width="130">
          <template #default="{ row }">{{ row.subjectName ?? '--' }}</template>
        </el-table-column>
        <el-table-column label="维度与权重摘要" min-width="240">
          <template #default="{ row }">
            <div class="weight-chips">
              <span v-for="dim in row.dimensions" :key="dim.dimensionId" class="chip">
                {{ dim.dimensionName }} {{ normalizeWeight(dim.weight, row.dimensions) }}%
              </span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-switch
              :model-value="row.status === 1"
              :disabled="!canEdit"
              size="small"
              @change="(value: string | number | boolean) => onToggle(row, Boolean(value))"
            />
          </template>
        </el-table-column>
        <el-table-column label="操作" width="140" fixed="right">
          <template #default="{ row }">
            <el-button link type="primary" size="small" @click="openEdit(row)">编辑</el-button>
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

    <!-- 新增 / 编辑模板（A-TP03 / A-TP04） -->
    <el-dialog v-model="editVisible" :title="editForm.id ? `编辑模板 · ${editForm.name}` : '新增面试模板'" width="600px">
      <el-form label-width="100px">
        <el-form-item label="模板名称" required>
          <el-input v-model="editForm.name" maxlength="100" />
        </el-form-item>
        <el-form-item label="关联学科" required>
          <el-select v-model="editForm.subjectId" class="block" placeholder="选择学科">
            <el-option v-for="s in subjectList" :key="s.id" :label="s.name" :value="s.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="维度与权重" required>
          <div class="grow">
            <div v-for="(item, index) in editForm.dimensions" :key="index" class="row mb8">
              <el-select v-model="item.dimensionId" class="dim-select" placeholder="选择维度">
                <el-option
                  v-for="dimension in dimensionList"
                  :key="dimension.id"
                  :label="dimension.name + (dimension.status === 1 ? '' : '（已停用）')"
                  :value="dimension.id"
                  :disabled="dimension.status !== 1"
                />
              </el-select>
              <el-input-number v-model="item.weight" :min="0.01" :max="100" :step="0.5" controls-position="right" />
              <el-button :icon="Delete" circle size="small" @click="editForm.dimensions.splice(index, 1)" />
            </div>
            <el-button size="small" :icon="Plus" :disabled="editForm.dimensions.length >= dimensionList.length" @click="addDimension">
              添加维度
            </el-button>
            <p class="field-tip">
              至少 1 个维度且权重不全为 0（30014）；权重合计不限，系统按比例归一化。
              当前归一化结果：
              <template v-if="normalizedPreview.length">
                <b v-for="view in normalizedPreview" :key="view.dimensionId" class="ml8">
                  {{ view.dimensionName }} {{ view.percent }}%
                </b>
              </template>
              <span v-else class="ml8">--</span>
            </p>
          </div>
        </el-form-item>
        <el-form-item v-if="editForm.id" label="状态">
          <el-switch v-model="editForm.enabled" active-text="启用" inactive-text="停用" />
        </el-form-item>
      </el-form>
      <p class="field-tip">编辑会全量覆盖维度权重；历史报告使用维度快照，不受模板变更影响（结论 31）。</p>
      <template #footer>
        <el-button @click="editVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submitEdit">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Delete, Plus } from '@element-plus/icons-vue'
import { useUserStore } from '@/store/user'
import {
  createInterviewTemplate,
  deleteInterviewTemplate,
  listDimensions,
  pageInterviewTemplates,
  updateInterviewTemplate,
  updateInterviewTemplateStatus,
} from '@/api/interview'
import { subjectOptions } from '@/api/subject'
import type { DimensionItem, DimensionWeightView, TemplateListItem } from '@/types/api'

const userStore = useUserStore()
const canAdd = computed(() => userStore.hasPermission('interview_template:add'))
const canEdit = computed(() => userStore.hasPermission('interview_template:edit'))
const canDelete = computed(() => userStore.hasPermission('interview_template:delete'))

const loading = ref(false)
const rows = ref<TemplateListItem[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)
const filters = reactive<{ subjectId?: number }>({})
const subjectList = ref<{ id: number; name: string }[]>([])
const dimensionList = ref<DimensionItem[]>([])

onMounted(async () => {
  await load()
  try {
    subjectList.value = await subjectOptions()
  } catch (error) {
    handleError(error)
  }
  try {
    dimensionList.value = await listDimensions()
  } catch {
    // 无 dimension:view 权限时维度下拉降级
  }
})

async function load(): Promise<void> {
  loading.value = true
  try {
    const result = await pageInterviewTemplates({
      subjectId: filters.subjectId,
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

function reload(): void {
  page.value = 1
  load()
}

/** 权重摘要展示按模板内合计归一化（展示层换算，不改存储值） */
function normalizeWeight(weight: string, dimensions: DimensionWeightView[]): number {
  const totalWeight = dimensions.reduce((sum, dim) => sum + Number(dim.weight), 0)
  if (totalWeight <= 0) return 0
  return Math.round((Number(weight) / totalWeight) * 100)
}

async function onToggle(template: TemplateListItem, enabled: boolean): Promise<void> {
  try {
    await updateInterviewTemplateStatus(template.id, enabled ? 1 : 0)
    ElMessage.success(enabled ? '已启用' : '已停用（学员端配置页不再选中）')
    await load()
  } catch (error) {
    handleError(error)
    load()
  }
}

async function onDelete(template: TemplateListItem): Promise<void> {
  try {
    await ElMessageBox.confirm(
      `删除模板「${template.name}」？被面试发起流水引用时删除将被阻断；历史记录靠模板名快照不受影响。`,
      '删除模板',
      { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' },
    )
  } catch {
    return
  }
  try {
    await deleteInterviewTemplate(template.id)
    ElMessage.success('已删除')
    reload()
  } catch (error) {
    const err = error as { code?: number; data?: { launchCount?: number }; message?: string }
    if (err.code === 30007) {
      ElMessage.warning(`模板已被 ${err.data?.launchCount ?? '若干'} 次面试发起引用，删除被阻断（D4-12）`)
    } else {
      handleError(error)
    }
  }
}

// ===== 新增 / 编辑 =====

const editVisible = ref(false)
const saving = ref(false)
const editForm = reactive<{
  id?: number
  name: string
  subjectId?: number
  dimensions: { dimensionId?: number; weight: number }[]
  enabled: boolean
  version?: number
}>({ name: '', subjectId: undefined, dimensions: [], enabled: true })

const normalizedPreview = computed(() => {
  const valid = editForm.dimensions.filter((item) => item.dimensionId && item.weight > 0)
  const totalWeight = valid.reduce((sum, item) => sum + item.weight, 0)
  if (totalWeight <= 0) return []
  return valid.map((item) => ({
    dimensionId: item.dimensionId!,
    dimensionName: dimensionList.value.find((d) => d.id === item.dimensionId)?.name ?? `#${item.dimensionId}`,
    percent: Math.round((item.weight / totalWeight) * 100),
  }))
})

function addDimension(): void {
  const used = new Set(editForm.dimensions.map((item) => item.dimensionId))
  const next = dimensionList.value.find((dimension) => dimension.status === 1 && !used.has(dimension.id))
  editForm.dimensions.push({ dimensionId: next?.id, weight: 1 })
}

async function openEdit(template: TemplateListItem | null): Promise<void> {
  if (template) {
    editForm.id = template.id
    editForm.name = template.name
    editForm.subjectId = template.subjectId
    editForm.dimensions = template.dimensions.map((dim) => ({
      dimensionId: dim.dimensionId,
      weight: Number(dim.weight),
    }))
    editForm.enabled = template.status === 1
    editForm.version = template.version
  } else {
    editForm.id = undefined
    editForm.name = ''
    editForm.subjectId = undefined
    editForm.dimensions = []
    editForm.enabled = true
    editForm.version = undefined
    addDimension()
  }
  editVisible.value = true
}

async function submitEdit(): Promise<void> {
  if (!editForm.name.trim()) {
    ElMessage.warning('模板名称不能为空')
    return
  }
  if (!editForm.subjectId) {
    ElMessage.warning('请选择关联学科')
    return
  }
  const valid = editForm.dimensions.filter((item) => item.dimensionId && item.weight > 0)
  if (valid.length === 0) {
    ElMessage.warning('至少 1 个维度且权重大于 0（30014）')
    return
  }
  saving.value = true
  try {
    const payload = {
      name: editForm.name.trim(),
      subjectId: editForm.subjectId,
      dimensions: valid.map((item) => ({ dimensionId: item.dimensionId!, weight: item.weight })),
      status: editForm.enabled ? 1 : 0,
      version: editForm.version,
    }
    if (editForm.id) {
      await updateInterviewTemplate(editForm.id, payload)
      ElMessage.success('已保存（维度权重全量覆盖）')
    } else {
      await createInterviewTemplate(payload)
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

function handleError(error: unknown): void {
  const err = error as { code?: number; message?: string }
  if (err.code === 30014) {
    ElMessage.error(err.message ?? '模板维度权重非法（30014）')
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
  gap: 10px;
  margin-bottom: 14px;
  flex-wrap: wrap;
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
.weight-chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.chip {
  background: #f4f6fc;
  border-radius: 7px;
  padding: 3px 9px;
  font-size: 12px;
  color: #414958;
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
.ml8 {
  margin-left: 8px;
}
.mb8 {
  margin-bottom: 8px;
}
.pager {
  display: flex;
  justify-content: flex-end;
  margin-top: 14px;
}
.block {
  width: 100%;
}
.dim-select {
  width: 200px;
}
.field-tip {
  color: var(--muted);
  font-size: 12px;
  line-height: 1.6;
  margin: 4px 0 0;
}
</style>
