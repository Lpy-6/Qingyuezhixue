<template>
  <div class="page">
    <div class="page-head">
      <h3>角色管理（预置四角色 + 可配角色）</h3>
      <el-button type="primary" :icon="Plus" @click="openCreate">新增角色</el-button>
    </div>

    <div class="role-grid">
      <div v-for="role in roles" :key="role.id" class="card role-card">
        <div class="row between">
          <div>
            <b>{{ role.name }}</b>
            <span class="code mono">{{ role.code }}</span>
            <el-tag v-if="role.isPreset === 1" size="small" type="warning" effect="light" class="ml8">预置</el-tag>
            <el-tag v-if="role.code === 'super_admin'" size="small" type="danger" effect="light" class="ml8">全部权限</el-tag>
          </div>
          <el-tag size="small" effect="plain">{{ role.userCount }} 个用户</el-tag>
        </div>
        <p class="desc">{{ role.description || '暂无描述' }}</p>
        <p class="perm-line">权限：{{ role.code === 'super_admin' ? '全部 46 项' : `${role.permissionCount} 项` }}
          <template v-if="role.code !== 'super_admin' && role.permissionGroups.length">
            · {{ role.permissionGroups.join(' / ') }}
          </template>
        </p>
        <div class="row actions">
          <el-button
            v-if="role.code !== 'super_admin'"
            size="small"
            :icon="Key"
            @click="openPermTree(role)"
          >编辑权限</el-button>
          <el-button
            v-if="role.isPreset !== 1"
            size="small"
            type="danger"
            plain
            :icon="Delete"
            @click="onDelete(role)"
          >删除</el-button>
        </div>
      </div>
    </div>

    <p class="foot-note">
      角色管理仅超级管理员可访问（04 §5.13，不设权限码）；不提供角色基本信息编辑；
      权限分配为全量覆盖（单事务删旧插新）；预置角色不可删（30004），角色下有用户时不可删（30003）。
    </p>

    <!-- 新增角色（A-L02；不提供编辑基本信息接口） -->
    <el-dialog v-model="createVisible" title="新增角色" width="460px">
      <el-form :model="createForm" label-width="90px">
        <el-form-item label="角色名称" required>
          <el-input v-model="createForm.name" maxlength="50" placeholder="如：面试运营" />
        </el-form-item>
        <el-form-item label="角色编码" required>
          <el-input v-model="createForm.code" maxlength="50" placeholder="唯一；字母开头，如 interview_ops" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="createForm.description" type="textarea" :rows="3" maxlength="255" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button :icon="Close" @click="createVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" :icon="Check" @click="submitCreate">创建</el-button>
      </template>
    </el-dialog>

    <!-- 权限树编辑（A-L04 / A-L05） -->
    <el-dialog v-model="permVisible" :title="permRole ? `编辑权限 · ${permRole.name}` : '编辑权限'" width="680px">
      <div v-if="permRole?.code === 'super_admin'" class="super-note">
        超级管理员拥有全部权限（内置，不可修改 30004）。
      </div>
      <div v-loading="permLoading" class="perm-tree">
        <div v-for="group in tree" :key="group.id" class="perm-group">
          <div class="perm-group-name">{{ group.name }}</div>
          <div class="perm-items">
            <el-checkbox
              v-for="item in group.children ?? []"
              :key="item.id"
              v-model="checked[item.id]"
              :disabled="permRole?.code === 'super_admin'"
              :label="item.name"
              class="perm-check"
            />
          </div>
        </div>
      </div>
      <template #footer>
        <el-button :icon="Close" @click="permVisible = false">取消</el-button>
        <el-button
          v-if="permRole?.code !== 'super_admin'"
          type="primary"
          :loading="permSaving"
          :icon="Check"
          @click="submitPermissions"
        >保存（全量覆盖）</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Check, Close, Delete, Key, Plus } from '@element-plus/icons-vue'
import {
  createRole,
  deleteRole,
  listRoles,
  permissionTree,
  saveRolePermissions,
} from '@/api/role'
import type { PermissionNode, RoleView } from '@/types/api'

const roles = ref<RoleView[]>([])
const loadingData = ref(false)

onMounted(load)

async function load(): Promise<void> {
  loadingData.value = true
  try {
    roles.value = await listRoles()
  } catch (error) {
    handleError(error)
  } finally {
    loadingData.value = false
  }
}

// ===== 新增角色 =====

const createVisible = ref(false)
const saving = ref(false)
const createForm = reactive({ name: '', code: '', description: '' })

function openCreate(): void {
  createForm.name = ''
  createForm.code = ''
  createForm.description = ''
  createVisible.value = true
}

async function submitCreate(): Promise<void> {
  const name = createForm.name.trim()
  const code = createForm.code.trim()
  if (!name || !code) {
    ElMessage.warning('名称与编码不能为空')
    return
  }
  if (!/^[a-zA-Z][a-zA-Z0-9_]*$/.test(code)) {
    ElMessage.warning('编码须以字母开头，仅含字母、数字与下划线')
    return
  }
  saving.value = true
  try {
    await createRole({ name, code, description: createForm.description.trim() || undefined })
    ElMessage.success('已创建')
    createVisible.value = false
    load()
  } catch (error) {
    handleError(error)
  } finally {
    saving.value = false
  }
}

// ===== 权限树 =====

const permVisible = ref(false)
const permLoading = ref(false)
const permSaving = ref(false)
const permRole = ref<RoleView | null>(null)
const tree = ref<PermissionNode[]>([])
const checked = reactive<Record<number, boolean>>({})

async function openPermTree(role: RoleView): Promise<void> {
  permRole.value = role
  permVisible.value = true
  permLoading.value = true
  try {
    const result = await permissionTree(role.id)
    tree.value = result.tree
    Object.keys(checked).forEach((key) => delete checked[Number(key)])
    for (const id of result.checkedIds) {
      checked[id] = true
    }
  } catch (error) {
    permVisible.value = false
    handleError(error)
  } finally {
    permLoading.value = false
  }
}

async function submitPermissions(): Promise<void> {
  if (!permRole.value) return
  const ids = Object.entries(checked)
    .filter(([, value]) => value)
    .map(([key]) => Number(key))
  permSaving.value = true
  try {
    await saveRolePermissions(permRole.value.id, ids)
    ElMessage.success('权限已保存（全量覆盖）；相关在线账号会话已失效，重新登录后生效')
    permVisible.value = false
    load()
  } catch (error) {
    handleError(error)
  } finally {
    permSaving.value = false
  }
}

// ===== 删除 =====

async function onDelete(role: RoleView): Promise<void> {
  try {
    await ElMessageBox.confirm(`将删除自定义角色「${role.name}」。`, '删除角色', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning',
    })
  } catch {
    return
  }
  try {
    await deleteRole(role.id)
    ElMessage.success('已删除')
    load()
  } catch (error) {
    handleError(error)
  }
}

function handleError(error: unknown): void {
  const err = error as { code?: number; message?: string }
  const texts: Record<number, string> = {
    30001: '角色编码已存在',
    30003: '角色下存在用户，不可删除',
    30004: '内置账号或超管角色不可操作',
    10002: '无权限执行此操作',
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
.page-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.page-head h3 {
  margin: 0;
  font-size: 16px;
}
.role-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(340px, 1fr));
  gap: 14px;
}
.card {
  background: var(--card);
  border-radius: var(--radius);
  box-shadow: 0 1px 3px rgba(28, 40, 80, 0.05);
  padding: 18px;
}
.row {
  display: flex;
  align-items: center;
  gap: 8px;
}
.between {
  justify-content: space-between;
}
.code {
  margin-left: 8px;
  padding: 1px 7px;
  border-radius: 6px;
  background: #f1f3f9;
  color: var(--muted);
  font-size: 12px;
}
.ml8 {
  margin-left: 8px;
}
.desc {
  color: var(--muted);
  font-size: 13px;
  margin: 12px 0 6px;
  min-height: 20px;
}
.perm-line {
  color: var(--muted);
  font-size: 12.5px;
}
.actions {
  margin-top: 12px;
}
.foot-note {
  color: var(--muted);
  font-size: 12px;
}
.mono {
  font-family: 'JetBrains Mono', Consolas, monospace;
}
.super-note {
  background: var(--warn-bg, #fff7e8);
  color: #92600a;
  border-radius: 10px;
  padding: 10px 14px;
  font-size: 13px;
  margin-bottom: 12px;
}
.perm-tree {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
  max-height: 420px;
  overflow-y: auto;
}
.perm-group {
  border: 1px solid var(--line);
  border-radius: 10px;
  padding: 10px 12px;
}
.perm-group-name {
  font-weight: 700;
  font-size: 13px;
  margin-bottom: 6px;
  color: var(--primary-deep);
}
.perm-items {
  display: flex;
  flex-direction: column;
}
.perm-check {
  height: 28px;
}
</style>
