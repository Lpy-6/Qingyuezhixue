<template>
  <div class="page">
    <div class="card">
      <div class="toolbar">
        <el-input
          v-model="filters.keyword"
          class="kw"
          placeholder="搜索用户 / 操作 / 目标"
          clearable
          @keyup.enter="reload"
          @clear="reload"
        />
        <el-select v-model="filters.action" class="sel" placeholder="全部类型" clearable @change="reload">
          <el-option v-for="item in ACTION_OPTIONS" :key="item" :label="item" :value="item" />
        </el-select>
        <el-date-picker
          v-model="dateRange"
          type="daterange"
          range-separator="至"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          value-format="YYYY-MM-DD"
          class="range"
          @change="reload"
        />
        <span class="grow" />
        <el-button :icon="Download" @click="onExport" :loading="exporting">导出日志</el-button>
        <el-button v-if="canLogView" type="danger" plain :icon="DeleteFilled" @click="onClear">清空日志</el-button>
      </div>

      <el-table
        v-loading="loading"
        :data="rows"
        empty-text="没有匹配的日志"
        highlight-current-row
        class="log-table"
        @row-click="openDetail"
      >
        <el-table-column label="用户" width="140" prop="username" show-overflow-tooltip />
        <el-table-column label="操作" width="110">
          <template #default="{ row }">
            <el-tag size="small" :type="tagType(row.action)" effect="light">{{ row.action }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="目标" prop="targetName" min-width="200" show-overflow-tooltip />
        <el-table-column label="IP 地址" width="140">
          <template #default="{ row }"><span class="mono muted">{{ row.ip }}</span></template>
        </el-table-column>
        <el-table-column label="时间" width="170">
          <template #default="{ row }"><span class="mono muted">{{ formatUtc(row.createdAt) }}</span></template>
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
        记录后台全部写操作（含用户/角色管理、重置密码、清空）、登录登出与导出动作；
        时间以 UTC 存储、本地时区展示；清空日志为物理删除（全站唯一例外，不可恢复），建议先导出备份。
      </p>
    </div>

    <!-- 日志详情弹窗（A-G02） -->
    <el-dialog v-model="detailVisible" title="日志详情" width="560px">
      <template v-if="detail">
        <el-descriptions :column="2" border size="small">
          <el-descriptions-item label="用户">{{ detail.username }}</el-descriptions-item>
          <el-descriptions-item label="操作">{{ detail.action }}</el-descriptions-item>
          <el-descriptions-item label="IP">{{ detail.ip }}</el-descriptions-item>
          <el-descriptions-item label="时间">{{ formatUtc(detail.createdAt) }}（UTC 存储）</el-descriptions-item>
        </el-descriptions>
        <div class="detail-box">
          <div class="lb">目标</div>
          <div>{{ detail.targetName }}</div>
        </div>
        <div class="detail-box mt8">
          <div class="lb">详情</div>
          <div>{{ detail.detail || '--' }}</div>
        </div>
      </template>
      <template #footer>
        <el-button type="primary" :icon="Close" @click="detailVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Close, DeleteFilled, Download } from '@element-plus/icons-vue'
import { useUserStore } from '@/store/user'
import { clearLogs, exportLogs, pageLogs } from '@/api/log'
import type { OperationLogView } from '@/types/api'
import { formatUtc } from '@/utils/format'

const userStore = useUserStore()
const canLogView = computed(() => userStore.hasPermission('system:log_view'))

/** E8 中文枚举（04 §5.14） */
const ACTION_OPTIONS = [
  '登录', '登出', '新增', '修改', '删除', '禁用启用',
  '审核', '导入', '导出', '重置密码', '清空', '其他',
]

const loading = ref(false)
const exporting = ref(false)
const rows = ref<OperationLogView[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)
const filters = reactive<{ keyword: string; action?: string }>({ keyword: '' })
const dateRange = ref<[string, string] | null>(null)

onMounted(load)

async function load(): Promise<void> {
  loading.value = true
  try {
    const result = await pageLogs({
      keyword: filters.keyword.trim() || undefined,
      action: filters.action,
      startDate: dateRange.value?.[0],
      endDate: dateRange.value?.[1],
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
  load()
}

/** 操作类型 tag 配色（登录蓝 / 新增绿 / 删除红 / 其他灰） */
function tagType(action: string): 'primary' | 'success' | 'warning' | 'danger' | 'info' {
  if (action === '登录' || action === '登出') return 'primary'
  if (action === '新增' || action === '导入') return 'success'
  if (action === '修改' || action === '审核' || action === '重置密码') return 'warning'
  if (action === '删除' || action === '清空') return 'danger'
  return 'info'
}

async function onExport(): Promise<void> {
  exporting.value = true
  try {
    await exportLogs({
      keyword: filters.keyword.trim() || undefined,
      action: filters.action,
      startDate: dateRange.value?.[0],
      endDate: dateRange.value?.[1],
    })
    ElMessage.success('已导出（导出动作本身也进了日志）')
    reload()
  } catch (error) {
    const err = error as { code?: number; message?: string }
    ElMessage.error(err.message ?? '导出失败，请稍后重试')
  } finally {
    exporting.value = false
  }
}

async function onClear(): Promise<void> {
  try {
    await ElMessageBox.confirm(
      '这是物理删除（全站唯一的物理删除例外），此操作不可恢复。建议先导出备份。',
      '清空全部操作日志？',
      { confirmButtonText: '清空日志', cancelButtonText: '取消', type: 'error' },
    )
  } catch {
    return
  }
  try {
    await clearLogs()
    ElMessage.success('日志已清空（物理删除）')
    reload()
  } catch (error) {
    const err = error as { code?: number; message?: string }
    ElMessage.error(err.message ?? '操作失败，请稍后重试')
  }
}

// ===== 详情 =====

const detailVisible = ref(false)
const detail = ref<OperationLogView | null>(null)

async function openDetail(row: OperationLogView): Promise<void> {
  detail.value = row
  detailVisible.value = true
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
.toolbar .kw {
  width: 220px;
}
.toolbar .sel {
  width: 130px;
}
.toolbar .range {
  width: 240px;
}
.grow {
  flex: 1;
}
.log-table :deep(.el-table__row) {
  cursor: pointer;
}
.mono {
  font-family: 'JetBrains Mono', Consolas, monospace;
  font-size: 12.5px;
}
.muted {
  color: var(--muted);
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
.detail-box {
  border: 1px solid var(--line);
  border-radius: 10px;
  padding: 10px 14px;
  font-size: 13.5px;
}
.lb {
  color: var(--muted);
  font-size: 12px;
  margin-bottom: 4px;
}
.mt8 {
  margin-top: 8px;
}
</style>
