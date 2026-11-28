<template>
  <div class="page">
    <div class="card">
      <!-- 学科选择 + 规模说明（A-K01） -->
      <div class="toolbar">
        <el-select v-model="subjectId" class="sel" placeholder="选择学科" @change="load">
          <el-option v-for="s in subjectList" :key="s.id" :label="s.name" :value="s.id" />
        </el-select>
        <span class="muted small">
          两级受控树：一级分类 → 二级知识点；刷题与面试共用同一棵树（结论 9/22）；
          节点只停用不删除（结论 45）；建议每学科 10–20 分类、每分类 5–15 知识点。
        </span>
        <span class="grow" />
        <el-button v-if="canAdd" type="primary" :icon="Plus" :disabled="!subjectId" @click="openEdit(null, null)">
          新增一级分类
        </el-button>
      </div>

      <el-empty v-if="!subjectId && !loading" description="请选择学科查看知识点树" />
      <el-empty v-else-if="categories.length === 0 && !loading" description="该学科暂无知识点分类" />

      <!-- 分类卡片（一级） -->
      <div v-loading="loading" class="cat-list">
        <div v-for="category in categories" :key="category.id" class="cat-card">
          <div class="row">
            <b>{{ category.name }}</b>
            <el-tag size="small" :type="category.status === 1 ? 'success' : 'info'" effect="light">
              {{ category.status === 1 ? '启用' : '停用' }}
            </el-tag>
            <span class="muted tiny">
              {{ category.children.length }} 个知识点 · 刷题 {{ category.questionCount }} · 面试 {{ category.interviewQuestionCount }}
            </span>
            <span class="grow" />
            <el-switch
              :model-value="category.status === 1"
              :disabled="!canEdit"
              size="small"
              @change="(value: string | number | boolean) => onToggle(category, Boolean(value))"
            />
            <el-button v-if="canEdit" size="small" @click="openEdit(category, null)">编辑</el-button>
            <el-button v-if="canAdd" size="small" :icon="Plus" @click="openEdit(null, category)">添加知识点</el-button>
          </div>

          <!-- 知识点行（二级） -->
          <el-table v-if="category.children.length" :data="category.children" size="small" class="mt8">
            <el-table-column label="知识点" min-width="180">
              <template #default="{ row }">
                {{ row.name }}
                <el-tag v-if="row.status !== 1" size="small" type="info" effect="light">停用</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="刷题引用" width="90">
              <template #default="{ row }">{{ row.questionCount }}</template>
            </el-table-column>
            <el-table-column label="面试引用" width="90">
              <template #default="{ row }">{{ row.interviewQuestionCount }}</template>
            </el-table-column>
            <el-table-column label="操作" width="150">
              <template #default="{ row }">
                <el-switch
                  :model-value="row.status === 1"
                  :disabled="!canEdit"
                  size="small"
                  @change="(value: string | number | boolean) => onToggle(row, Boolean(value))"
                />
                <el-button v-if="canEdit" link type="primary" size="small" class="ml8" @click="openEdit(row, null)">编辑</el-button>
              </template>
            </el-table-column>
          </el-table>
          <p v-else class="muted tiny mt8">该分类下暂无知识点</p>
        </div>
      </div>
    </div>

    <!-- 新增 / 编辑节点（A-K02 / A-K03） -->
    <el-dialog
      v-model="editVisible"
      :title="editForm.id ? `编辑节点 · ${editForm.name}` : editForm.parentId ? `新增知识点 · ${parentCategory?.name ?? ''}` : '新增一级分类'"
      width="420px"
    >
      <el-form label-width="90px">
        <el-form-item label="名称" required>
          <el-input v-model="editForm.name" maxlength="50" />
        </el-form-item>
        <el-form-item v-if="!editForm.id" label="排序号">
          <el-input-number v-model="editForm.sortOrder" :min="0" controls-position="right" />
        </el-form-item>
      </el-form>
      <p class="field-tip">同学科同级名称唯一（30001）；停用节点不参与新录入，历史数据不受影响。</p>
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
import {
  createKnowledgeNode,
  listKnowledgeNodes,
  updateKnowledgeNode,
  updateKnowledgeNodeStatus,
} from '@/api/knowledge'
import { subjectOptions } from '@/api/subject'
import type { KnowledgeNodeView } from '@/types/api'

const userStore = useUserStore()
const canAdd = computed(() => userStore.hasPermission('knowledge:add'))
const canEdit = computed(() => userStore.hasPermission('knowledge:edit'))

interface CategoryView extends KnowledgeNodeView {
  children: KnowledgeNodeView[]
}

const loading = ref(false)
const subjectId = ref<number | undefined>(undefined)
const subjectList = ref<{ id: number; name: string }[]>([])
const nodes = ref<KnowledgeNodeView[]>([])

const categories = computed<CategoryView[]>(() => {
  const cats: CategoryView[] = nodes.value
    .filter((node) => node.parentId === null)
    .map((node) => ({ ...node, children: [] }))
  for (const child of nodes.value.filter((node) => node.parentId !== null)) {
    const cat = cats.find((c) => c.id === child.parentId)
    if (cat) cat.children.push(child)
  }
  return cats
})

onMounted(async () => {
  try {
    subjectList.value = await subjectOptions()
    subjectId.value = subjectList.value[0]?.id
    if (subjectId.value) await load()
  } catch (error) {
    handleError(error)
  }
})

async function load(): Promise<void> {
  if (!subjectId.value) return
  loading.value = true
  try {
    nodes.value = await listKnowledgeNodes(subjectId.value)
  } catch (error) {
    handleError(error)
  } finally {
    loading.value = false
  }
}

// ===== 新增 / 编辑 =====

const editVisible = ref(false)
const saving = ref(false)
const editForm = reactive<{
  id?: number
  parentId?: number
  name: string
  sortOrder: number
  version?: number
}>({ name: '', sortOrder: 0 })

const parentCategory = computed(() =>
  editForm.parentId ? categories.value.find((c) => c.id === editForm.parentId) : null,
)

function openEdit(node: KnowledgeNodeView | null, parent: CategoryView | null): void {
  editForm.id = node?.id
  editForm.parentId = node?.parentId ?? parent?.id
  editForm.name = node?.name ?? ''
  editForm.sortOrder = node?.sortOrder ?? 0
  editForm.version = node?.version
  editVisible.value = true
}

async function submitEdit(): Promise<void> {
  if (!subjectId.value) return
  if (!editForm.name.trim()) {
    ElMessage.warning('名称不能为空')
    return
  }
  saving.value = true
  try {
    if (editForm.id) {
      await updateKnowledgeNode(editForm.id, {
        name: editForm.name.trim(),
        version: editForm.version,
      })
      ElMessage.success('已保存')
    } else {
      const result = await createKnowledgeNode({
        subjectId: subjectId.value,
        parentId: editForm.parentId,
        name: editForm.name.trim(),
        sortOrder: editForm.sortOrder,
      })
      ElMessage.success('已创建')
      // 规模超限只提示不拦截（结论 104）
      if (result.scaleWarning) {
        ElMessage.warning(result.scaleWarning)
      }
    }
    editVisible.value = false
    await load()
  } catch (error) {
    handleError(error)
  } finally {
    saving.value = false
  }
}

// ===== 启停（A-K04） =====

async function onToggle(node: KnowledgeNodeView, enabled: boolean): Promise<void> {
  try {
    await updateKnowledgeNodeStatus(node.id, enabled ? 1 : 0)
    ElMessage.success(enabled ? '已启用' : '已停用（不参与新录入，不影响历史）')
  } catch (error) {
    handleError(error)
  }
  load()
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
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 14px;
  flex-wrap: wrap;
}
.toolbar .sel {
  width: 180px;
}
.grow {
  flex: 1;
}
.row {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}
.cat-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  min-height: 120px;
}
.cat-card {
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 12px 14px;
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
.mt8 {
  margin-top: 8px;
}
.field-tip {
  color: var(--muted);
  font-size: 12px;
  line-height: 1.6;
  margin: 4px 0 0;
}
.block {
  width: 100%;
}
</style>
