<template>
  <div class="page">
    <div class="card">
      <div class="toolbar">
        <span class="muted small">
          能力维度字典（默认 6 个，结论 83）：只停用不删除（D4-11）；报告使用维度快照，字典变更不回写历史（结论 31）。
        </span>
        <span class="grow" />
        <el-button v-if="canEdit" type="primary" :icon="Plus" @click="openEdit(null)">新增维度</el-button>
      </div>

      <!-- 维度列表（A-DIM01） -->
      <el-table :data="rows" v-loading="loading" empty-text="暂无维度">
        <el-table-column prop="sortOrder" label="排序" width="70" />
        <el-table-column label="维度名称" min-width="160">
          <template #default="{ row }"><b>{{ row.name }}</b></template>
        </el-table-column>
        <el-table-column label="说明" min-width="240">
          <template #default="{ row }">
            <span class="muted">{{ row.description ?? '--' }}</span>
          </template>
        </el-table-column>
        <el-table-column label="被模板引用" width="110">
          <template #default="{ row }">
            <el-tag v-if="row.templateCount > 0" size="small" type="primary" effect="light">
              {{ row.templateCount }} 个模板
            </el-tag>
            <span v-else class="muted small">未被使用</span>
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
        <el-table-column label="操作" width="90" fixed="right">
          <template #default="{ row }">
            <el-button v-if="canEdit" link type="primary" size="small" @click="openEdit(row)">编辑</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>

    <!-- 新增 / 编辑维度（A-DIM02 / A-DIM03；新增随 dimension:edit 权限承载） -->
    <el-dialog v-model="editVisible" :title="editForm.id ? `编辑维度 · ${editForm.name}` : '新增能力维度'" width="440px">
      <el-form label-width="90px">
        <el-form-item label="维度名称" required>
          <el-input v-model="editForm.name" maxlength="50" />
        </el-form-item>
        <el-form-item label="说明">
          <el-input v-model="editForm.description" type="textarea" :rows="2" maxlength="255" />
        </el-form-item>
        <el-form-item label="排序号">
          <el-input-number v-model="editForm.sortOrder" :min="0" controls-position="right" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submitEdit">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { Plus } from '@element-plus/icons-vue'
import { useUserStore } from '@/store/user'
import { createDimension, listDimensions, updateDimension, updateDimensionStatus } from '@/api/interview'
import type { DimensionItem } from '@/types/api'

const userStore = useUserStore()
const canEdit = computed(() => userStore.hasPermission('dimension:edit'))

const loading = ref(false)
const rows = ref<DimensionItem[]>([])

onMounted(load)

async function load(): Promise<void> {
  loading.value = true
  try {
    rows.value = await listDimensions()
  } catch (error) {
    handleError(error)
  } finally {
    loading.value = false
  }
}

async function onToggle(dimension: DimensionItem, enabled: boolean): Promise<void> {
  try {
    await updateDimensionStatus(dimension.id, enabled ? 1 : 0)
    ElMessage.success(enabled ? '已启用' : '已停用（不参与新模板，不影响历史报告）')
    await load()
  } catch (error) {
    handleError(error)
    load()
  }
}

const editVisible = ref(false)
const saving = ref(false)
const editForm = reactive<{
  id?: number
  name: string
  description: string
  sortOrder: number
  version?: number
}>({ name: '', description: '', sortOrder: 0 })

function openEdit(dimension: DimensionItem | null): void {
  editForm.id = dimension?.id
  editForm.name = dimension?.name ?? ''
  editForm.description = dimension?.description ?? ''
  editForm.sortOrder = dimension?.sortOrder ?? 0
  editForm.version = dimension?.version
  editVisible.value = true
}

async function submitEdit(): Promise<void> {
  if (!editForm.name.trim()) {
    ElMessage.warning('维度名称不能为空')
    return
  }
  saving.value = true
  try {
    const payload = {
      name: editForm.name.trim(),
      description: editForm.description.trim() || undefined,
      sortOrder: editForm.sortOrder,
      version: editForm.version,
    }
    if (editForm.id) {
      await updateDimension(editForm.id, payload)
      ElMessage.success('已保存')
    } else {
      await createDimension(payload)
      ElMessage.success('已创建')
    }
    editVisible.value = false
    await load()
  } catch (error) {
    handleError(error)
  } finally {
    saving.value = false
  }
}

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
}
.grow {
  flex: 1;
}
.muted {
  color: var(--muted);
}
.small {
  font-size: 12px;
}
</style>
