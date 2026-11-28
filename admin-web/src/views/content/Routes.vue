<template>
  <div class="page">
    <div class="grid-head">
      <h3>学习路线</h3>
      <div class="row">
        <el-select v-model="filters.status" class="sel" placeholder="全部状态" clearable @change="reload">
          <el-option label="启用" :value="1" />
          <el-option label="禁用" :value="0" />
        </el-select>
        <el-button v-if="canAdd" type="primary" :icon="Plus" @click="openEdit(null)">新建路线</el-button>
      </div>
    </div>

    <!-- 路线卡片列表（A-R01） -->
    <div v-loading="loading" class="route-grid">
      <div v-for="route in rows" :key="route.id" class="card route-card">
        <div class="route-head">
          <div class="route-title">
            <b>{{ route.name }}</b>
            <el-tag size="small" :type="route.status === 1 ? 'success' : 'info'" effect="light">
              {{ route.status === 1 ? '启用' : '禁用' }}
            </el-tag>
          </div>
          <el-tag size="small" effect="plain">{{ route.subjectName ?? '--' }}</el-tag>
        </div>
        <div class="muted small mt8">
          <span v-if="route.targetEducation">适合学历：{{ route.targetEducation }}</span>
          <span v-else>课程数 <b class="text">{{ route.courseCount }}</b> · 总时长 <b class="text">{{ formatDuration(route.totalDurationMinutes) }}</b></span>
        </div>
        <div class="course-chips mt8">
          <span v-for="course in route.coursePreview" :key="course.routeCourseId" class="chip">
            {{ course.name }}
          </span>
          <span v-if="route.courseCount > route.coursePreview.length" class="chip more">
            +{{ route.courseCount - route.coursePreview.length }}
          </span>
          <span v-if="route.courseCount === 0" class="muted tiny">尚未引用课程</span>
        </div>
        <p v-if="route.description" class="desc muted small">{{ route.description }}</p>
        <div class="row route-ops">
          <el-button size="small" type="primary" plain :icon="View" @click="openDetail(route)">详情 / 预览</el-button>
          <el-button v-if="canEdit" size="small" @click="openEdit(route)">编辑</el-button>
          <el-switch
            v-if="canEdit"
            :model-value="route.status === 1"
            size="small"
            @change="(value: string | number | boolean) => onToggle(route, Boolean(value))"
          />
          <span class="grow" />
          <el-button v-if="canDelete" size="small" type="danger" plain @click="onDelete(route)">删除</el-button>
        </div>
      </div>
      <el-empty v-if="!loading && rows.length === 0" description="暂无学习路线" class="grid-empty" />
    </div>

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

    <!-- 新建 / 编辑基本信息（A-R02 / A-R03） -->
    <el-dialog v-model="editVisible" :title="editForm.id ? `编辑路线 · ${editForm.name}` : '新建路线'" width="520px">
      <el-form label-width="100px">
        <el-form-item label="路线名称" required>
          <el-input v-model="editForm.name" maxlength="100" />
        </el-form-item>
        <el-form-item label="关联学科" required>
          <el-select v-model="editForm.subjectId" class="block" placeholder="选择学科">
            <el-option v-for="s in subjectList" :key="s.id" :label="s.name" :value="s.id" />
          </el-select>
        </el-form-item>
        <el-form-item label="适合学历">
          <el-input v-model="editForm.targetEducation" maxlength="100" placeholder="如 在校本科 / 转行零基础" />
        </el-form-item>
        <el-form-item label="适合人群">
          <el-input v-model="editForm.audience" maxlength="100" />
        </el-form-item>
        <el-form-item label="路线图标">
          <el-input v-model="editForm.icon" maxlength="8" placeholder="Emoji，留空默认" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="editForm.description" type="textarea" :rows="3" maxlength="5000" />
        </el-form-item>
        <el-form-item v-if="editForm.id" label="状态">
          <el-switch v-model="editForm.enabled" active-text="启用" inactive-text="禁用（学员端不可见）" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="editVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submitEdit">保存</el-button>
      </template>
    </el-dialog>

    <!-- 详情 / 学员视角预览（A-R06）+ 引用课程管理（A-R07~A-R09） -->
    <el-drawer v-model="detailVisible" :title="detail ? `路线详情 · ${detail.name}` : '路线详情'" size="640px">
      <template v-if="detail">
        <el-descriptions :column="2" border size="small" class="mb12">
          <el-descriptions-item label="学科">{{ detail.subjectName ?? '--' }}</el-descriptions-item>
          <el-descriptions-item label="状态">{{ detail.status === 1 ? '启用' : '禁用' }}</el-descriptions-item>
          <el-descriptions-item label="适合学历">{{ detail.targetEducation ?? '--' }}</el-descriptions-item>
          <el-descriptions-item label="适合人群">{{ detail.audience ?? '--' }}</el-descriptions-item>
        </el-descriptions>
        <p v-if="detail.description" class="desc muted small">{{ detail.description }}</p>
        <div class="row between mt12">
          <h4 class="block-label">课程引用（{{ detail.courses.length }}）· 引用顺序即学习顺序</h4>
          <el-button v-if="canEdit" size="small" type="primary" :icon="Plus" @click="openAddCourses">从课程库添加</el-button>
        </div>
        <el-table :data="detail.courses" size="small" empty-text="尚未引用课程，点击右上角「从课程库添加」">
          <el-table-column label="#" width="46">
            <template #default="{ $index }">{{ $index + 1 }}</template>
          </el-table-column>
          <el-table-column label="课程" min-width="180" show-overflow-tooltip>
            <template #default="{ row }">{{ row.name }}</template>
          </el-table-column>
          <el-table-column label="BV号" width="130">
            <template #default="{ row }"><span class="mono">{{ row.bvid ?? '--' }}</span></template>
          </el-table-column>
          <el-table-column label="时长" width="80">
            <template #default="{ row }">{{ formatDuration(row.durationMinutes) }}</template>
          </el-table-column>
          <el-table-column v-if="canEdit" label="操作" width="150" fixed="right">
            <template #default="{ $index, row }">
              <el-button size="small" :icon="ArrowUp" circle :disabled="$index === 0" @click="onSortCourse($index, -1)" />
              <el-button size="small" :icon="ArrowDown" circle :disabled="$index === detail!.courses.length - 1" @click="onSortCourse($index, 1)" />
              <el-button size="small" type="danger" plain @click="onRemoveCourse(row)">移除</el-button>
            </template>
          </el-table-column>
        </el-table>
        <p class="field-tip">学员端按此顺序学习；移除引用后，该引用上的「已学」勾选随之失效。</p>
      </template>

      <!-- 从课程库添加（A-R07：搜索、分组、已添加禁用、多选） -->
      <el-dialog v-model="addVisible" title="从课程库添加课程" width="560px" append-to-body>
        <el-input
          v-model="addKeyword"
          class="mb8"
          placeholder="搜索课程标题"
          clearable
          @input="loadPickList"
        />
        <div class="pick-groups">
          <template v-for="group in pickGroups" :key="group.label">
            <div class="pick-group-label">{{ group.label }}</div>
            <el-checkbox-group v-model="addSelection" class="pick-list">
              <el-checkbox
                v-for="course in group.items"
                :key="course.id"
                :value="course.id"
                :disabled="course.alreadyAdded"
              >
                {{ course.name }}
                <span class="muted tiny">（{{ course.bvid ?? '无 BV 号' }} · {{ formatDuration(course.durationMinutes) }}）</span>
                <span v-if="course.alreadyAdded" class="muted tiny">已添加</span>
              </el-checkbox>
            </el-checkbox-group>
            <p v-if="group.items.length === 0" class="muted tiny">无可添加课程</p>
          </template>
        </div>
        <template #footer>
          <el-button @click="addVisible = false">取消</el-button>
          <el-button type="primary" :disabled="addSelection.length === 0" :loading="adding" @click="submitAddCourses">
            添加（{{ addSelection.length }}）
          </el-button>
        </template>
      </el-dialog>
    </el-drawer>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { ArrowDown, ArrowUp, Plus, View } from '@element-plus/icons-vue'
import { useUserStore } from '@/store/user'
import {
  addRouteCourses,
  createRoute,
  deleteRoute,
  pageRoutes,
  removeRouteCourse,
  routeDetail,
  sortRouteCourses,
  updateRoute,
  updateRouteStatus,
} from '@/api/route'
import { pageCourses } from '@/api/course'
import { subjectOptions } from '@/api/subject'
import type { CourseView, RouteCard, RouteDetail } from '@/types/api'

const userStore = useUserStore()
const canAdd = computed(() => userStore.hasPermission('route:add'))
const canEdit = computed(() => userStore.hasPermission('route:edit'))
const canDelete = computed(() => userStore.hasPermission('route:delete'))

const loading = ref(false)
const rows = ref<RouteCard[]>([])
const total = ref(0)
const page = ref(1)
const pageSize = ref(10)
const filters = reactive<{ status?: number }>({})
const subjectList = ref<{ id: number; name: string }[]>([])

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
    const result = await pageRoutes({ status: filters.status, page: page.value, pageSize: pageSize.value })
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

function formatDuration(minutes: number | null | undefined): string {
  if (minutes == null) return '--'
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`
}

// ===== 状态 / 删除 =====

async function onToggle(route: RouteCard, enabled: boolean): Promise<void> {
  try {
    await updateRouteStatus(route.id, enabled ? 1 : 0)
    ElMessage.success(enabled ? '已启用' : '已禁用（学员端不可见）')
    await load()
  } catch (error) {
    handleError(error)
    load()
  }
}

async function onDelete(route: RouteCard): Promise<void> {
  try {
    await ElMessageBox.confirm(
      `删除路线「${route.name}」？将级联移除其全部课程引用（课程本身不受影响），已学勾选随之失效。`,
      '删除路线',
      { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' },
    )
  } catch {
    return
  }
  try {
    await deleteRoute(route.id)
    ElMessage.success('已删除')
    reload()
  } catch (error) {
    handleError(error)
  }
}

// ===== 新建 / 编辑 =====

const editVisible = ref(false)
const saving = ref(false)
const editForm = reactive<{
  id?: number
  name: string
  subjectId?: number
  targetEducation: string
  audience: string
  icon: string
  description: string
  enabled: boolean
  version?: number
}>({ name: '', subjectId: undefined, targetEducation: '', audience: '', icon: '', description: '', enabled: true })

function openEdit(route: RouteCard | null): void {
  editForm.id = route?.id
  editForm.name = route?.name ?? ''
  editForm.subjectId = route?.subjectId
  editForm.targetEducation = route?.targetEducation ?? ''
  editForm.audience = route?.audience ?? ''
  editForm.icon = route?.icon ?? ''
  editForm.description = route?.description ?? ''
  editForm.enabled = route ? route.status === 1 : true
  editForm.version = route?.version
  editVisible.value = true
}

async function submitEdit(): Promise<void> {
  if (!editForm.name.trim()) {
    ElMessage.warning('路线名称不能为空')
    return
  }
  if (!editForm.subjectId) {
    ElMessage.warning('请选择关联学科')
    return
  }
  saving.value = true
  try {
    const payload = {
      name: editForm.name.trim(),
      subjectId: editForm.subjectId,
      icon: editForm.icon.trim() || undefined,
      targetEducation: editForm.targetEducation.trim() || undefined,
      audience: editForm.audience.trim() || undefined,
      description: editForm.description.trim() || undefined,
      status: editForm.enabled ? 1 : 0,
      version: editForm.version,
    }
    if (editForm.id) {
      await updateRoute(editForm.id, payload)
      ElMessage.success('已保存')
    } else {
      const detail = await createRoute(payload)
      ElMessage.success('已创建，请在详情中引用课程')
      editVisible.value = false
      reload()
      openDetailById(detail.id)
      return
    }
    editVisible.value = false
    reload()
  } catch (error) {
    handleError(error)
  } finally {
    saving.value = false
  }
}

// ===== 详情抽屉与课程引用管理 =====

const detailVisible = ref(false)
const detail = ref<RouteDetail | null>(null)

async function openDetail(route: RouteCard): Promise<void> {
  await openDetailById(route.id)
}

async function openDetailById(id: number): Promise<void> {
  detailVisible.value = true
  detail.value = null
  try {
    detail.value = await routeDetail(id)
  } catch (error) {
    detailVisible.value = false
    handleError(error)
  }
}

async function refreshDetail(): Promise<void> {
  if (detail.value) {
    detail.value = await routeDetail(detail.value.id)
  }
}

async function onSortCourse(index: number, offset: -1 | 1): Promise<void> {
  if (!detail.value) return
  const courses = [...detail.value.courses]
  const target = index + offset
  if (target < 0 || target >= courses.length) return
  ;[courses[index], courses[target]] = [courses[target], courses[index]]
  try {
    await sortRouteCourses(detail.value.id, courses.map((c) => c.routeCourseId))
    await refreshDetail()
    ElMessage.success('已调整顺序')
  } catch (error) {
    handleError(error)
  }
}

async function onRemoveCourse(course: { courseId: number; name: string }): Promise<void> {
  if (!detail.value) return
  try {
    await ElMessageBox.confirm(`从路线移除「${course.name}」？课程本身不受影响，可随时重新添加。`, '移除课程引用', {
      confirmButtonText: '移除',
      cancelButtonText: '取消',
      type: 'warning',
    })
  } catch {
    return
  }
  try {
    await removeRouteCourse(detail.value.id, course.courseId)
    ElMessage.success('已移除')
    await refreshDetail()
  } catch (error) {
    handleError(error)
  }
}

// ===== 从课程库添加（A-R07：搜索、分组、已添加禁用、多选） =====

const addVisible = ref(false)
const addKeyword = ref('')
const addSelection = ref<number[]>([])
const adding = ref(false)
const pickCourses = ref<(CourseView & { alreadyAdded: boolean })[]>([])

const pickGroups = computed(() => {
  const sameSubject = pickCourses.value.filter((c) => c.subjectId === detail.value?.subjectId)
  const others = pickCourses.value.filter((c) => c.subjectId !== detail.value?.subjectId)
  return [
    { label: `本学科（${detail.value?.subjectName ?? ''}）`, items: sameSubject },
    { label: '其他学科（跨学科补充）', items: others },
  ].filter((group) => group.items.length > 0 || group.label.startsWith('本学科'))
})

function openAddCourses(): void {
  addKeyword.value = ''
  addSelection.value = []
  addVisible.value = true
  loadPickList()
}

async function loadPickList(): Promise<void> {
  if (!detail.value) return
  const addedIds = new Set(detail.value.courses.map((c) => c.courseId))
  try {
    const result = await pageCourses({ keyword: addKeyword.value.trim() || undefined, pageSize: 50 })
    pickCourses.value = result.list.map((course) => ({ ...course, alreadyAdded: addedIds.has(course.id) }))
  } catch (error) {
    handleError(error)
  }
}

async function submitAddCourses(): Promise<void> {
  if (!detail.value || addSelection.value.length === 0) return
  adding.value = true
  try {
    const added = await addRouteCourses(detail.value.id, addSelection.value)
    ElMessage.success(`已添加 ${added} 门课程至末尾`)
    addVisible.value = false
    await refreshDetail()
  } catch (error) {
    handleError(error)
  } finally {
    adding.value = false
  }
}

function handleError(error: unknown): void {
  const err = error as { code?: number; message?: string }
  if (err.code === 10004) {
    ElMessage.error('数据已被他人修改，请刷新后重试')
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
.grid-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.grid-head h3 {
  margin: 0;
  font-size: 15px;
}
.row {
  display: flex;
  align-items: center;
  gap: 10px;
}
.sel {
  width: 140px;
}
.route-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(400px, 1fr));
  gap: 14px;
  min-height: 160px;
}
.grid-empty {
  grid-column: 1 / -1;
}
.route-card {
  background: var(--card);
  border-radius: var(--radius);
  box-shadow: 0 1px 3px rgba(28, 40, 80, 0.05);
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 4px;
}
.route-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
}
.route-title {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}
.course-chips {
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
  max-width: 180px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.chip.more {
  background: var(--primary-soft);
  color: var(--primary-deep);
}
.desc {
  margin: 4px 0 0;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.route-ops {
  margin-top: 8px;
}
.grow {
  flex: 1;
}
.pager {
  display: flex;
  justify-content: flex-end;
}
.text {
  color: var(--text);
}
.muted {
  color: var(--muted);
}
.small {
  font-size: 12.5px;
}
.tiny {
  font-size: 11px;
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
.mb12 {
  margin-bottom: 12px;
}
.block-label {
  margin: 0;
  font-size: 13.5px;
}
.mono {
  font-family: 'JetBrains Mono', Consolas, monospace;
  font-size: 12px;
}
.block {
  width: 100%;
}
.between {
  justify-content: space-between;
}
.field-tip {
  color: var(--muted);
  font-size: 12px;
  line-height: 1.6;
  margin: 8px 0 0;
}
.pick-groups {
  max-height: 320px;
  overflow-y: auto;
}
.pick-group-label {
  font-size: 12px;
  font-weight: 600;
  color: var(--muted);
  margin: 10px 0 4px;
}
.pick-list {
  display: flex;
  flex-direction: column;
}
</style>
