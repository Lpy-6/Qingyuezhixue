<template>
  <div class="page">
    <div class="card">
      <!-- 批量操作条 -->
      <div v-if="canEdit || canDisable" class="batch-bar" :class="{ show: selection.size > 0 }">
        <span>已选择 {{ selection.size }} 项</span>
        <span class="grow" />
        <template v-if="canEdit">
          <el-button size="small" :icon="CircleCheck" @click="onBatchStatus(1)">批量启用</el-button>
          <el-button size="small" type="warning" plain :icon="CircleClose" @click="onBatchStatus(0)">批量禁用</el-button>
        </template>
        <el-button v-if="canDisable" size="small" type="danger" plain :icon="DeleteFilled" @click="onBatchDelete">
          批量删除
        </el-button>
      </div>

      <!-- 筛选工具条 -->
      <div class="toolbar">
        <el-input
          v-model="filters.keyword"
          class="kw"
          placeholder="搜索用户名 / 手机号"
          clearable
          @keyup.enter="reload"
          @clear="reload"
        />
        <el-select
          v-if="roleOptions.length > 0"
          v-model="filters.roleId"
          class="sel"
          placeholder="全部角色"
          clearable
          @change="reload"
        >
          <el-option
            v-for="role in roleOptions"
            :key="role.id"
            :label="role.name"
            :value="role.id"
          />
        </el-select>
        <el-select v-model="filters.status" class="sel" placeholder="全部状态" clearable @change="reload">
          <el-option label="启用" :value="1" />
          <el-option label="禁用" :value="0" />
        </el-select>
        <span class="grow" />
        <el-button v-if="canAdd" type="primary" :icon="Plus" @click="openEdit(null)">新增用户</el-button>
      </div>

      <!-- 列表（A-M01：复选框/用户/手机号/角色/状态/最后登录/操作） -->
      <el-table :data="rows" v-loading="loading" empty-text="没有匹配的后台用户" @selection-change="onSelectionChange">
        <el-table-column v-if="canEdit || canDisable" type="selection" width="42" :selectable="(row: AdminUserView) => !row.isBuiltin" />
        <el-table-column label="用户" min-width="180">
          <template #default="{ row }">
            <b class="user-link" @click="openDetail(row)">{{ row.username }}</b>
            <el-tag v-if="row.isBuiltin === 1" size="small" type="warning" effect="light" class="ml8">内置账号</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="手机号" width="140">
          <template #default="{ row }">
            <span class="mono">{{ maskMobile(row.mobile) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="角色" width="130">
          <template #default="{ row }">
            <el-tag size="small" :type="row.roleCode === 'super_admin' ? 'danger' : 'primary'" effect="light">
              {{ row.roleName ?? '--' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="状态" width="90">
          <template #default="{ row }">
            <el-switch
              :model-value="row.status === 1"
              :disabled="row.isBuiltin === 1 || !canEdit"
              @change="(value: string | number | boolean) => onToggleStatus(row, Boolean(value))"
            />
          </template>
        </el-table-column>
        <el-table-column label="最后登录" width="170">
          <template #default="{ row }">
            <span class="muted">{{ formatUtc(row.lastLoginAt) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="230" fixed="right">
          <template #default="{ row }">
            <template v-if="row.isBuiltin !== 1">
              <el-button v-if="canEdit" link type="primary" size="small" :icon="Key" @click="onResetPassword(row)">重置密码</el-button>
              <el-button v-if="canEdit" link type="primary" size="small" :icon="EditPen" @click="openEdit(row)">编辑</el-button>
            </template>
            <template v-else>
              <el-tooltip content="30004：内置账号不可操作" placement="top">
                <el-button link size="small" :icon="Key" disabled>重置密码</el-button>
              </el-tooltip>
              <el-tooltip content="30004：内置账号不可操作" placement="top">
                <el-button link size="small" :icon="EditPen" disabled>编辑</el-button>
              </el-tooltip>
            </template>
            <el-button
              v-if="canDisable && row.isBuiltin !== 1"
              link
              type="danger"
              size="small"
              :icon="Delete"
              @click="onDelete(row)"
            >删除</el-button>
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
        超级管理员为内置唯一账号，不可被创建、不可被切换为其他角色（防提权 30004）；
        重置密码重置为系统默认密码，不由人输入，重置后该账号已有会话即时失效。
      </p>
    </div>

    <!-- 新增 / 编辑弹窗（A-M02 / A-M03） -->
    <el-dialog v-model="editVisible" :title="editForm.id ? `编辑后台用户 · ${editForm.username}` : '新增后台用户'" width="480px">
      <el-form :model="editForm" label-width="90px">
        <el-form-item label="用户名" required>
          <el-input v-model="editForm.username" :disabled="Boolean(editForm.id)" maxlength="50" placeholder="唯一登录凭证，创建后不可修改" />
        </el-form-item>
        <el-form-item label="手机号">
          <el-input v-model="editForm.mobile" maxlength="11" placeholder="选填" />
        </el-form-item>
        <el-form-item label="邮箱">
          <el-input v-model="editForm.email" maxlength="100" placeholder="选填" />
        </el-form-item>
        <el-form-item label="角色" required>
          <el-select
            v-model="editForm.roleId"
            class="block"
            :disabled="editForm.builtinRoleLocked"
            placeholder="选择角色（不含超管）"
          >
            <el-option v-for="role in assignableRoles" :key="role.id" :label="role.name" :value="role.id" />
          </el-select>
          <p v-if="editForm.builtinRoleLocked" class="field-tip">内置超级管理员角色只读（30004 防提权）。</p>
        </el-form-item>
        <el-form-item v-if="!editForm.id" label="密码" required>
          <el-input v-model="editForm.password" type="password" show-password maxlength="20" placeholder="6~20 位" />
        </el-form-item>
        <el-form-item label="状态">
          <el-switch v-model="editForm.enabled" active-text="启用" inactive-text="禁用" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button :icon="Close" @click="editVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" :icon="Check" @click="submitEdit">{{ editForm.id ? '保存' : '创建' }}</el-button>
      </template>
    </el-dialog>

    <!-- 重置密码结果（明文仅此一次） -->
    <el-dialog v-model="resetVisible" title="重置成功" width="440px" :close-on-click-modal="false">
      <div class="reset-note">
        新密码：<b class="mono pwd">{{ resetPassword }}</b>
      </div>
      <p class="field-tip">
        请立即线下告知该用户；系统不保存明文，此弹窗关闭后不再显示。该账号的已有会话已全部失效。
      </p>
      <template #footer>
        <el-button type="primary" :icon="Check" @click="resetVisible = false">我已记录</el-button>
      </template>
    </el-dialog>

    <!-- 用户详情 + 最近操作（A-M08） -->
    <el-dialog v-model="detailVisible" :title="detail ? `用户详情 · ${detail.user.username}` : '用户详情'" width="720px">
      <template v-if="detail">
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="用户名">{{ detail.user.username }}</el-descriptions-item>
          <el-descriptions-item label="角色">{{ detail.user.roleName ?? '--' }}</el-descriptions-item>
          <el-descriptions-item label="手机号">{{ maskMobile(detail.user.mobile) }}</el-descriptions-item>
          <el-descriptions-item label="邮箱">{{ detail.user.email ?? '--' }}</el-descriptions-item>
          <el-descriptions-item label="状态">{{ detail.user.status === 1 ? '启用' : '禁用' }}</el-descriptions-item>
          <el-descriptions-item label="最后登录">{{ formatUtc(detail.user.lastLoginAt) }}</el-descriptions-item>
        </el-descriptions>
        <p class="block-label">最近操作</p>
        <el-table :data="detail.logs.list" size="small" empty-text="暂无操作记录">
          <el-table-column label="操作" width="100">
            <template #default="{ row }"><el-tag size="small" effect="plain">{{ row.action }}</el-tag></template>
          </el-table-column>
          <el-table-column label="目标" prop="targetName" min-width="120" show-overflow-tooltip />
          <el-table-column label="时间" width="160">
            <template #default="{ row }">{{ formatUtc(row.createdAt) }}</template>
          </el-table-column>
        </el-table>
        <el-pagination
          v-model:current-page="detailLogPage"
          :page-size="detailLogPageSize"
          :total="detail.logs.total"
          layout="prev, pager, next"
          small
          class="mt12"
          @current-change="loadDetail(detail!.user.id)"
        />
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
  Close,
  Delete,
  DeleteFilled,
  EditPen,
  Key,
  Plus,
} from '@element-plus/icons-vue'
import { useUserStore } from '@/store/user'
import {
  batchDeleteUsers,
  batchUserStatus,
  createUser,
  deleteUser,
  pageUsers,
  resetUserPassword,
  updateUser,
  userDetail,
} from '@/api/user'
import { listRoles } from '@/api/role'
import type { AdminUserDetail, AdminUserView, RoleView } from '@/types/api'
import { formatUtc, maskMobile } from '@/utils/format'

const userStore = useUserStore()

const canAdd = computed(() => userStore.hasPermission('user:add'))
const canEdit = computed(() => userStore.hasPermission('user:edit'))
const canDisable = computed(() => userStore.hasPermission('user:disable'))

const loading = ref(false)
const rows = ref<AdminUserView[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)
const selection = ref(new Set<number>())
const filters = reactive<{ keyword: string; roleId?: number; status?: number }>({ keyword: '' })

// 角色下拉数据源 GET /roles 仅超管开放（04 §5.13）；非超管时降级隐藏角色筛选
const roleOptions = ref<RoleView[]>([])
const assignableRoles = computed(() => roleOptions.value.filter((role) => role.code !== 'super_admin'))

onMounted(async () => {
  await load()
  try {
    roleOptions.value = await listRoles()
  } catch {
    // 非超管无法加载角色列表：隐藏角色筛选，接口仍按 roleId 参数支持
  }
})

async function load(): Promise<void> {
  loading.value = true
  try {
    const result = await pageUsers({
      keyword: filters.keyword.trim() || undefined,
      roleId: filters.roleId,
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

function onSelectionChange(selected: AdminUserView[]): void {
  selection.value = new Set(selected.map((row) => row.id))
}

async function onToggleStatus(row: AdminUserView, enabled: boolean): Promise<void> {
  const status = enabled ? 1 : 0
  try {
    await batchUserStatus([row.id], status)
    row.status = status
    ElMessage.success(enabled ? '已启用' : '已禁用，其已有会话即时失效')
  } catch (error) {
    handleError(error)
  }
  load()
}

async function onBatchStatus(status: number): Promise<void> {
  if (selection.value.size === 0) {
    ElMessage.warning('请先勾选用户')
    return
  }
  try {
    await ElMessageBox.confirm(
      `${status === 1 ? '批量启用' : '批量禁用'} ${selection.value.size} 个用户？禁用后其已有会话即时失效。`,
      status === 1 ? '批量启用' : '批量禁用',
      { confirmButtonText: '确认', cancelButtonText: '取消', type: 'warning' },
    )
  } catch {
    return
  }
  try {
    const result = await batchUserStatus([...selection.value], status)
    showBatchResult(result, status === 1 ? '已启用' : '已禁用')
  } catch (error) {
    handleError(error)
  }
  reload()
}

async function onDelete(row: AdminUserView): Promise<void> {
  try {
    await ElMessageBox.confirm(`删除后台用户「${row.username}」？将逻辑删除该账号。`, '删除后台用户', {
      confirmButtonText: '删除',
      cancelButtonText: '取消',
      type: 'warning',
    })
  } catch {
    return
  }
  try {
    await deleteUser(row.id)
    ElMessage.success('已删除')
  } catch (error) {
    handleError(error)
  }
  reload()
}

async function onBatchDelete(): Promise<void> {
  if (selection.value.size === 0) {
    ElMessage.warning('请先勾选用户')
    return
  }
  try {
    await ElMessageBox.confirm(
      `批量删除 ${selection.value.size} 个用户？将逻辑删除所选账号（内置超管除外）。`,
      '批量删除',
      { confirmButtonText: '批量删除', cancelButtonText: '取消', type: 'warning' },
    )
  } catch {
    return
  }
  try {
    const result = await batchDeleteUsers([...selection.value])
    showBatchResult(result, '已删除')
  } catch (error) {
    handleError(error)
  }
  reload()
}

function showBatchResult(result: { success: number; skipped: { id: number; reason: string }[] }, verb: string): void {
  const skipText = result.skipped.map((item) => `用户 ${item.id}：${item.reason}`).join('；')
  ElMessage({
    type: result.skipped.length ? 'warning' : 'success',
    message: `${verb} ${result.success} 个用户${skipText ? `；跳过：${skipText}` : ''}`,
    duration: 5000,
  })
}

async function onResetPassword(row: AdminUserView): Promise<void> {
  try {
    await ElMessageBox.confirm(
      `重置「${row.username}」的后台密码？将重置为系统默认密码（不由人输入），重置后请线下告知本人。`,
      '重置密码',
      { confirmButtonText: '重置', cancelButtonText: '取消', type: 'warning' },
    )
  } catch {
    return
  }
  try {
    const result = await resetUserPassword(row.id)
    resetPassword.value = result.newPassword
    resetVisible.value = true
  } catch (error) {
    handleError(error)
  }
}

// ===== 新增 / 编辑 =====

const editVisible = ref(false)
const saving = ref(false)
const editForm = reactive<{
  id?: number
  username: string
  mobile: string
  email: string
  roleId?: number
  password: string
  enabled: boolean
  builtinRoleLocked: boolean
}>({ username: '', mobile: '', email: '', password: '', enabled: true, builtinRoleLocked: false })

function openEdit(row: AdminUserView | null): void {
  editForm.id = row?.id
  editForm.username = row?.username ?? ''
  editForm.mobile = row?.mobile ?? ''
  editForm.email = row?.email ?? ''
  editForm.roleId = row?.roleId ?? assignableRoles.value[0]?.id
  editForm.password = ''
  editForm.enabled = row ? row.status === 1 : true
  editForm.builtinRoleLocked = row?.isBuiltin === 1
  editVisible.value = true
}

async function submitEdit(): Promise<void> {
  const username = editForm.username.trim()
  if (!editForm.id && !username) {
    ElMessage.warning('请输入用户名')
    return
  }
  if (!editForm.id && editForm.password.length < 6) {
    ElMessage.warning('密码至少 6 位')
    return
  }
  if (editForm.mobile && !/^1[3-9]\d{9}$/.test(editForm.mobile)) {
    ElMessage.warning('手机号格式不正确')
    return
  }
  if (!editForm.roleId) {
    ElMessage.warning('请选择角色')
    return
  }
  saving.value = true
  try {
    if (editForm.id) {
      await updateUser(editForm.id, {
        mobile: editForm.mobile.trim() || undefined,
        email: editForm.email.trim() || undefined,
        roleId: editForm.builtinRoleLocked ? undefined : editForm.roleId,
        status: editForm.enabled ? 1 : 0,
      })
      ElMessage.success('已保存')
    } else {
      await createUser({
        username,
        mobile: editForm.mobile.trim() || undefined,
        email: editForm.email.trim() || undefined,
        roleId: editForm.roleId,
        password: editForm.password,
        status: editForm.enabled ? 1 : 0,
      })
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

// ===== 详情 =====

const detailVisible = ref(false)
const detail = ref<AdminUserDetail | null>(null)
const detailLogPage = ref(1)
const detailLogPageSize = 5

async function openDetail(row: AdminUserView): Promise<void> {
  detailLogPage.value = 1
  detailVisible.value = true
  detail.value = null
  try {
    detail.value = await userDetail(row.id, detailLogPage.value, detailLogPageSize)
  } catch (error) {
    detailVisible.value = false
    handleError(error)
  }
}

async function loadDetail(id: number): Promise<void> {
  try {
    detail.value = await userDetail(id, detailLogPage.value, detailLogPageSize)
  } catch (error) {
    handleError(error)
  }
}

// ===== 错误提示 =====

const resetVisible = ref(false)
const resetPassword = ref('')

function handleError(error: unknown): void {
  const err = error as { code?: number; message?: string }
  const texts: Record<number, string> = {
    30001: '用户名已存在',
    30002: '手机号已存在',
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
.mono {
  font-family: 'JetBrains Mono', Consolas, monospace;
  font-size: 13px;
}
.muted {
  color: var(--muted);
  font-size: 13px;
}
.user-link {
  cursor: pointer;
}
.user-link:hover {
  color: var(--primary);
}
.ml8 {
  margin-left: 8px;
}
.pager {
  display: flex;
  justify-content: flex-end;
  margin-top: 14px;
}
.foot-note {
  color: var(--muted);
  font-size: 12px;
  margin-top: 10px;
}
.block {
  width: 100%;
}
.field-tip {
  color: var(--muted);
  font-size: 12px;
  line-height: 1.6;
}
.reset-note {
  background: var(--info-bg, #edf2ff);
  border-radius: 10px;
  padding: 14px 16px;
  font-size: 14px;
}
.pwd {
  font-size: 16px;
  color: var(--primary-deep);
}
.block-label {
  font-weight: 600;
  font-size: 13px;
  margin: 14px 0 8px;
}
.mt12 {
  margin-top: 12px;
}
</style>
