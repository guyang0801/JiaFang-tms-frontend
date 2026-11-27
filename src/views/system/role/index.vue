<script lang="ts" setup>
// 角色管理 · 列表页（配方页：data-recipe 根容器 + 契约令牌/语义区 + 静态列常量）
// 口径来源：DESIGN.md §二/§三/§四/§六 + 产品需求-角色管理 V0.3（Q-R01~R07）
// 页面层只调用组件库登记件，禁裸 el-*（prototype_gate 第②层 BLOCK）
// 角色特有：名称链接开详情（四页签）、行内菜单权限/数据权限/成员入口、内置角色禁改禁删
import { computed, onMounted, reactive, ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnColumnSetting } from '@/components/TnColumnSetting'
import { TnDialog } from '@/components/TnDialog'
import { TnDropdown } from '@/components/TnDropdown'
import { TnPagination } from '@/components/TnPagination'
import { TnQueryDrawer } from '@/components/TnQueryDrawer'
import type { TnQueryField } from '@/components/TnQueryDrawer'
import {
  OP_DATE,
  OP_ENUM,
  OP_NUMBER,
  OP_TEXT
} from '@/components/TnQueryDrawer'
import { TnSearch } from '@/components/TnSearch'
import { TnStatusTag } from '@/components/TnStatusTag'
import { TnTable } from '@/components/TnTable'
import { TnTableToolbar } from '@/components/TnTableToolbar'
import type { TnToolbarAction } from '@/components/TnTableToolbar'
import * as RoleApi from '@/api/system/role'
import { useConfirm } from '@/hooks/web/useConfirm'
import { useExportTask } from '@/hooks/web/useExportTask'
import { formatDate } from '@/utils/formatTime'
import { defaultColumns } from './role-columns'
import {
  isBuiltinRole,
  roleTypeMetaOf,
  roleTypeOptions,
  statusMetaOf,
  statusOptions
} from './role-options'
import RoleForm from './RoleForm.vue'
import RoleAssignMenuForm from './RoleAssignMenuForm.vue'
import RoleDataPermissionForm from './RoleDataPermissionForm.vue'
import RoleDetailDrawer from './RoleDetailDrawer.vue'
import RoleMembersDrawer from './RoleMembersDrawer.vue'
import RoleExportTask from './RoleExportTask.vue'

defineOptions({ name: 'SystemRole' })

const message = useMessage()

const loading = ref(false)
const list = ref<any[]>([])
const total = ref(0)
const checkedIds = ref<number[]>([])

const pager = reactive({ pageNo: 1, pageSize: 10 })

// 关键字 + 高级条件：高级字段随「列设置可见业务列」自适应，条件结构 { op, value }
const keyword = ref('')
interface AdvCond {
  op: string
  value?: any
  value2?: any
}
const advancedConditions = reactive<Record<string, AdvCond>>({})

// 后端时间字段为毫秒时间戳，统一交给 formatDate 归一（原始值也可能已是字符串）
const formatTime = (value?: string | number) => (value ? formatDate(value, 'YYYY-MM-DD HH:mm') : '-')

/* ---------- 列定义与列设置（锁定列不参与配置；抽屉本体是登记件 TnColumnSetting） ---------- */
const lockedColumns = defaultColumns.filter((col: any) => !col.prop)
const configurableColumns = defaultColumns
  .filter((col: any) => !!col.prop)
  .map((col: any) => ({ prop: col.prop, label: col.label, token: col.token }))
const defaultVisibleProps = defaultColumns
  .filter((col: any) => !!col.prop && col.visible !== false)
  .map((col: any) => col.prop)

const columnVisible = ref(false)
const visibleProps = ref<string[]>([...defaultVisibleProps])
const columnOrder = ref<string[]>(configurableColumns.map((col: any) => col.prop))
// 业务列自定义冻结：锁定 3 列之外，其余列可自行选择冻结左/右（默认全不冻结）
const fixedProps = ref<Record<string, 'left' | 'right' | ''>>({})

// 列设置只改显隐/顺序/冻结，列对象（宽度/插槽/token）仍来自 columns.ts 同一个来源
// 冻结列必须按「左冻结 → 普通 → 右冻结」入列，否则 el-table 固定列会错位
const visibleColumns = computed(() => {
  const left: any[] = []
  const mid: any[] = []
  const right: any[] = []
  for (const prop of columnOrder.value) {
    if (!visibleProps.value.includes(prop)) continue
    const col = defaultColumns.find((c: any) => c.prop === prop)
    if (!col) continue
    const side = fixedProps.value[prop]
    const item = side ? { ...col, fixed: side } : { ...col, fixed: false }
    if (side === 'left') left.push(item)
    else if (side === 'right') right.push(item)
    else mid.push(item)
  }
  return [...lockedColumns, ...left, ...mid, ...right]
})

const onColumnChange = (payload: {
  visible: string[]
  order: string[]
  fixed: Record<string, 'left' | 'right' | ''>
}) => {
  visibleProps.value = payload.visible
  columnOrder.value = payload.order
  fixedProps.value = payload.fixed || {}
}

/* ---------- 高级搜索（抽屉本体为登记件 TnQueryDrawer，字段随可见业务列自适应，一字段一行带操作符） ---------- */
const advancedVisible = ref(false)

// 高级字段 = 列设置中所有可见业务列（锁定列无 prop 被过滤），口径与参考原型一致
const advFields = computed<TnQueryField[]>(() =>
  visibleColumns.value
    .filter((c: any) => !!c.prop)
    .map((c: any) => {
      const key = c.prop as string
      if (key === 'type') {
        return { key, label: c.label, token: c.token, type: 'select' as const, options: roleTypeOptions, operators: OP_ENUM }
      }
      if (key === 'status') {
        return { key, label: c.label, token: c.token, type: 'select' as const, options: statusOptions, operators: OP_ENUM }
      }
      if (key === 'sort') {
        return { key, label: c.label, token: c.token, type: 'number' as const, operators: OP_NUMBER, placeholder: '如 1' }
      }
      if (key === 'createTime') {
        return { key, label: c.label, token: c.token, type: 'date' as const, operators: OP_DATE, placeholder: '请选择日期' }
      }
      return {
        key,
        label: c.label,
        token: c.token,
        type: 'input' as const,
        operators: OP_TEXT,
        placeholder: key === 'name' ? '请输入角色名称（模糊）' : '请输入角色标识（精确）'
      }
    })
)

const advLabelOf = (key: string) => advFields.value.find((f) => f.key === key)?.label || key
const advValueLabel = (key: string, value: any) => {
  if (key === 'type') return roleTypeMetaOf(Number(value)).label
  if (key === 'status') return statusMetaOf(Number(value)).label
  return String(value)
}

const advConditions = computed<Record<string, AdvCond>>(() => ({ ...advancedConditions }))

const activeConditions = computed(() =>
  Object.entries(advancedConditions).map(([key, cond]) => {
    const field = advFields.value.find((f) => f.key === key)
    const opLabel = field?.operators?.find((o) => o.value === cond.op)?.label || cond.op
    const valueLabel = cond.value2
      ? `${advValueLabel(key, cond.value)} 至 ${advValueLabel(key, cond.value2)}`
      : advValueLabel(key, cond.value)
    return { key, label: `${advLabelOf(key)}：${opLabel} ${valueLabel}` }
  })
)

const removeCondition = (index: number) => {
  const key = activeConditions.value[index]?.key
  if (!key) return
  delete advancedConditions[key]
  handleQuery()
}

/* ---------- 列表 ---------- */
// 关键字走名称模糊（后端 keyword 白名单列）；高级条件走结构化 conditions（对齐岗位/用户菜单范式，后端 QueryConditionResolver 统一解析）
const buildParams = (pageSize: number) => {
  return {
    pageNo: pager.pageNo,
    pageSize,
    keyword: keyword.value || undefined,
    conditions: Object.entries(advancedConditions).map(([field, cond]) => ({
      field,
      op: cond.op,
      value: cond.value,
      value2: cond.value2
    }))
  }
}

const getList = async () => {
  loading.value = true
  try {
    const data: any = await RoleApi.getRolePage(buildParams(pager.pageSize))
    // 操作人列归一：只取后端填充的昵称字段，空值归 '-'；禁回退原始 updater/creator（禁止透出 user id/seed）
    list.value = (data.list || []).map((row: any) => ({
      ...row,
      operator: row.updaterName || row.creatorName || '-'
    }))
    total.value = data.total || 0
  } finally {
    loading.value = false
  }
}

const handleQuery = () => {
  pager.pageNo = 1
  getList()
}

const handleKeyword = (value: string) => {
  keyword.value = value
  handleQuery()
}

// 抽屉只发非空条件（结构 { key: { op, value } }），整体替换生效条件；未出现的字段复位
const onAdvancedSearch = (values: Record<string, AdvCond>) => {
  Object.keys(advancedConditions).forEach((k) => delete advancedConditions[k])
  Object.assign(advancedConditions, values)
  handleQuery()
}

/* ---------- 主操作按钮条（登记件 TnTableToolbar）：新增角色 | 导出 批量删除 | 列设置 刷新 ---------- */
const primaryAction = { key: 'create', label: '新增角色', icon: 'ep:plus' }
const toolbarActions: TnToolbarAction[] = [
  { key: 'export', label: '导出', icon: 'ep:download', always: true },
  { key: 'delete', label: '批量删除', icon: 'ep:delete', variant: 'danger', always: false }
]

const onToolbarAction = (key: string) => {
  if (key === 'create') openCreate()
  else if (key === 'export') handleExport()
  else if (key === 'delete') askDeleteBatch()
}

const resetQuery = () => {
  keyword.value = ''
  Object.keys(advancedConditions).forEach((k) => delete advancedConditions[k])
  handleQuery()
}

const onPageChange = (page: number) => {
  pager.pageNo = page
  getList()
}

const onSizeChange = (size: number) => {
  pager.pageSize = size
  pager.pageNo = 1
  getList()
}

const onSelectionChange = (rows: any[]) => {
  checkedIds.value = rows.map((row) => row.id)
}

/* ---------- 抽屉：新增/编辑、菜单权限、数据权限、详情、成员、导出任务 ---------- */
const formRef = ref()
const assignMenuRef = ref()
const dataPermRef = ref()
const detailRef = ref()
const membersRef = ref()
const exportRef = ref()

const openCreate = () => formRef.value?.open('create')
const openEdit = (row: any) => formRef.value?.open('update', row)
const openAssignMenu = (row: any) => assignMenuRef.value?.open(row)
const openDataPerm = (row: any) => dataPermRef.value?.open(row)
const openDetail = (row: any) => detailRef.value?.open(row)
const openMembers = (row: any) => membersRef.value?.open(row)

/* ---------- 操作列「更多」收纳：按钮 >4 个时第 4 个为「更多」，展开至少 2 项（需求方 2026-11-26 规范） ---------- */
const moreActionsOf = (row: any) => [
  { key: 'members', label: '成员' },
  { key: row.status === 0 ? 'disable' : 'enable', label: row.status === 0 ? '停用' : '启用' },
  { key: 'delete', label: '删除', danger: true }
]

const onMoreAction = (key: string, row: any) => {
  if (key === 'members') openMembers(row)
  else if (key === 'disable' || key === 'enable') toggleStatus(row)
  else if (key === 'delete') askDelete(row)
}

/* ---------- 二次确认（启停/删除/批量删除/导出）：状态机在 useConfirm，弹窗是登记件 TnDialog ---------- */
const { confirmState, confirmLoading, askConfirm, closeConfirm, runConfirm } = useConfirm()
const exportTask = useExportTask<RoleApi.RoleVO>({
  submit: RoleApi.createExportTask,
  query: RoleApi.getExportTask,
  download: RoleApi.downloadExportTask
})

const toggleStatus = (row: any) => {
  const nextStatus = row.status === 0 ? 1 : 0
  const isStop = nextStatus === 1
  askConfirm(
    isStop ? '停用角色' : '启用角色',
    isStop
      ? `停用「${row.name}」后，挂该角色的账号权限立即不生效。`
      : `启用「${row.name}」后，该角色授权恢复生效。`,
    async () => {
      await RoleApi.updateRole({ ...row, status: nextStatus } as any)
      message.success(isStop ? '角色已停用' : '角色已启用')
      await getList()
    },
    isStop
  )
}

const removeOne = async (row: any) => {
  await RoleApi.deleteRole(row.id)
  message.success('角色已删除')
  await getList()
}

const askDelete = (row: any) => {
  askConfirm(
    '删除角色',
    `删除前会校验引用：被账号引用的角色将被拒绝并提示；删除「${row.name}」后不可恢复。`,
    () => removeOne(row)
  )
}

const askDeleteBatch = () => {
  if (!checkedIds.value.length) {
    message.warning('请先勾选要删除的角色')
    return
  }
  const ids = [...checkedIds.value]
  askConfirm(
    '批量删除角色',
    `将逐条校验后删除选中的 ${ids.length} 个角色：成功 X 条、跳过 Y 条（内置角色或被账号引用的角色会被跳过）。`,
    async () => {
      await RoleApi.deleteRoleList(ids)
      checkedIds.value = []
      message.success('批量删除已提交')
      await getList()
    }
  )
}

/* ---------- 导出：公共 useExportTask → 后端异步任务 → 任务中心展示 ---------- */
const handleExport = () => {
  askConfirm(
    '导出当前筛选结果',
    '导出走任务中心异步生成 .xlsx，完成后可在任务中心下载。',
    async () => {
      const task = await exportTask.submitExport(
        { ...buildParams(10000), pageNo: 1 } as any,
        '角色列表.xlsx'
      )
      exportRef.value?.addTask(task)
      exportRef.value?.open()
      message.success('导出任务已提交')
    },
    false
  )
}

onMounted(() => {
  getList()
})
</script>

<template>
  <div class="app-container role-page" data-recipe="list-drawer">
    <!-- 查询区 -->
    <section class="role-card role-card--query" data-gate="roleSearch">
      <TnSearch
        keyword-hint="支持角色名称模糊搜索"
        :conditions="activeConditions"
        @search="handleKeyword"
        @advanced="advancedVisible = true"
        @reset="resetQuery"
        @remove-condition="removeCondition"
      />
    </section>

    <!-- 列表：标题在左，全部主操作按钮同行在右（新增角色 | 导出 批量删除 | 列设置 刷新） -->
    <section class="role-card">
      <div class="role-card-head">
        <div class="role-card-title">
          全部角色
          <span class="role-card-sub">共 <b>{{ total }}</b> 个角色</span>
          <span v-if="checkedIds.length" class="role-card-selected">
            已选 <b>{{ checkedIds.length }}</b> 项
          </span>
        </div>
        <!-- 主按钮条为登记件 TnTableToolbar，契约门闩用 data-covers 显式委派 -->
        <TnTableToolbar
          as-primary-bar
          :primary-action="primaryAction"
          :selected-count="checkedIds.length"
          :actions="toolbarActions"
          show-export
          data-gate="roleCreate"
          data-covers="roleExport,roleColumns"
          @action="onToolbarAction"
          @refresh="getList"
          @export="handleExport"
          @columns="columnVisible = true"
        />
      </div>

      <!-- 操作人列由 TnTable 按 columns 渲染，契约门闩用 data-covers 显式委派 -->
      <TnTable
        :columns="visibleColumns"
        :data="list"
        :loading="loading"
        row-key="id"
        sticky-header
        :ops-width="300"
        ops-fixed="right"
        data-covers="operator"
        @selection-change="onSelectionChange"
      >
        <template #empty>
          <div class="role-empty">
            <p>暂无角色数据</p>
            <div class="role-empty-actions">
              <TnButton variant="primary" @click="openCreate">新增角色</TnButton>
            </div>
          </div>
        </template>
        <template #name="{ row }">
          <TnButton
            variant="text"
            class="role-name-link"
            data-gate="roleDetail"
            :title="`${row.name}${isBuiltinRole(row) ? '（内置角色，禁改基本信息/禁删）' : ''}`"
            @click="openDetail(row)"
          >
            <span class="role-name-text">{{ row.name }}</span>
          </TnButton>
        </template>
        <template #type="{ row }">
          <TnStatusTag plain :tone="roleTypeMetaOf(row.type).tone" :text="roleTypeMetaOf(row.type).label" />
        </template>
        <template #status="{ row }">
          <TnStatusTag :tone="statusMetaOf(row.status).tone" :text="statusMetaOf(row.status).label" />
        </template>
        <template #createTime="{ row }">{{ formatTime(row.createTime) }}</template>
        <template #ops="{ row }">
          <div class="ops-cell">
            <TnButton v-if="!isBuiltinRole(row)" variant="text" data-gate="roleUpdate" @click="openEdit(row)">
              编辑
            </TnButton>
            <TnButton variant="text" data-gate="roleMenuPerm" @click="openAssignMenu(row)">功能权限</TnButton>
            <TnButton variant="text" data-gate="roleDataPerm" @click="openDataPerm(row)">数据权限</TnButton>
            <!-- 内置角色无编辑/启停/删除，直显成员按钮（3 个，不触发收纳规则） -->
            <TnButton v-if="isBuiltinRole(row)" variant="text" data-gate="roleMembers" @click="openMembers(row)">
              成员
            </TnButton>
            <!-- 自定义角色 6 个操作 >4：编辑/功能权限/数据权限直显，成员/启停/删除收纳进「更多」（门闩 data-covers 委派） -->
            <TnDropdown
              v-else
              label="更多"
              :options="moreActionsOf(row)"
              data-covers="roleMembers,roleToggle,roleDelete"
              @command="(key) => onMoreAction(key, row)"
            />
          </div>
        </template>
      </TnTable>

      <div class="role-pager">
        <TnPagination
          :total="total"
          :page="pager.pageNo"
          :page-size="pager.pageSize"
          @update:page="onPageChange"
          @update:pageSize="onSizeChange"
        />
      </div>
    </section>

    <!-- 高级搜索：登记件 TnQueryDrawer 的操作符模式，字段随可见列自适应、一字段一行；类型/状态/时间等令牌由组件内部渲染 -->
    <TnQueryDrawer
      :model-value="advancedVisible"
      title="高级搜索"
      :size="680"
      :column-count="1"
      :fields="advFields"
      :conditions="advConditions"
      tip="条件行随列设置可见列自适应，一字段一行、不可增删；留空的条件不参与查询"
      data-gate="roleAdvanced"
      data-covers="name,code,type,status,createTime"
      @update:model-value="advancedVisible = $event"
      @search="onAdvancedSearch"
      @reset="resetQuery"
    />

    <!-- 列设置：登记件 TnColumnSetting（锁定列恒冻结三行展示、拖拽排序、恢复默认二次确认由组件内部兜住） -->
    <TnColumnSetting
      :model-value="columnVisible"
      :columns="configurableColumns"
      :visible="visibleProps"
      :default-visible="defaultVisibleProps"
      :fixed="fixedProps"
      @update:model-value="columnVisible = $event"
      @change="onColumnChange"
    />

    <!-- 二次确认：状态机来自 useConfirm，弹窗为登记件 TnDialog -->
    <TnDialog
      :model-value="confirmState.visible"
      :title="confirmState.title"
      width="440px"
      @update:model-value="closeConfirm"
    >
      <p class="confirm-text">{{ confirmState.text }}</p>
      <template #footer>
        <div class="drawer-foot">
          <TnButton @click="closeConfirm">取 消</TnButton>
          <TnButton
            :variant="confirmState.danger ? 'danger' : 'primary'"
            :loading="confirmLoading"
            @click="runConfirm"
          >
            {{ confirmState.okText }}
          </TnButton>
        </div>
      </template>
    </TnDialog>

    <!-- 表单 / 权限 / 详情 / 成员 / 导出任务 -->
    <RoleForm ref="formRef" @success="getList" />
    <RoleAssignMenuForm ref="assignMenuRef" @success="getList" />
    <RoleDataPermissionForm ref="dataPermRef" @success="getList" />
    <RoleDetailDrawer ref="detailRef" />
    <RoleMembersDrawer ref="membersRef" @success="getList" />
    <RoleExportTask ref="exportRef" :download-task="exportTask.downloadTask" />
  </div>
</template>

<style scoped lang="scss">
.role-page {
  padding: var(--page-pad);
  background: var(--tn-050);
  font-family: var(--tn-font);
}

.role-card {
  padding: 14px 16px;
  margin-bottom: 12px;
  border: 1px solid var(--tn-200);
  border-radius: var(--tn-radius-lg);
  background: var(--tn-0);
  box-shadow: var(--shadow);
}

.role-card--query {
  padding: 12px 16px;
  box-shadow: none;
}

.role-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
  flex-wrap: nowrap;
}

.role-card-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  color: var(--tn-900);
  font-size: var(--fs-title);
  font-weight: 600;

  &::before {
    content: '';
    width: 3px;
    height: 14px;
    border-radius: 1px;
    background: var(--tn-grad-brand);
  }
}

.role-card-sub {
  color: var(--tn-600);
  font-size: var(--fs-mini);
  font-weight: 400;

  b {
    color: var(--tn-primary);
    font-weight: 600;
  }
}

.role-card-selected {
  padding-left: 8px;
  border-left: 1px solid var(--tn-200);
  color: var(--tn-primary);
  font-size: var(--fs-mini);
  font-weight: 400;

  b {
    font-weight: 600;
  }
}

.el-button.role-name-link {
  display: inline-flex;
  max-width: 148px;
  min-width: 0;
  height: auto !important;
  padding: 0 !important;
  overflow: hidden;
  color: var(--tn-primary) !important;
  font-weight: 500;
  justify-content: flex-start;
  vertical-align: middle;
  white-space: nowrap;

  &:hover {
    text-decoration: underline;
  }
}

.role-name-text {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.role-empty {
  padding: 28px 0 22px;
  color: var(--tn-600);
  font-size: var(--fs-aux);

  p {
    margin: 0 0 12px;
  }
}

.role-empty-actions {
  display: flex;
  justify-content: center;
  gap: 8px;
}

@media (max-width: 1366px) {
  .role-card-head {
    flex-wrap: wrap;
    align-items: flex-start;
    gap: 8px 12px;
  }
}

.role-pager {
  display: flex;
  justify-content: flex-end;
  margin-top: 14px;
}

.drawer-foot {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.confirm-text {
  margin: 0;
  color: var(--tn-600);
  font-size: var(--fs-aux);
  line-height: 1.8;
}

.ops-cell {
  display: flex;
  flex-wrap: nowrap;
  gap: 6px;
  justify-content: center;
  white-space: nowrap;

  :deep(.el-button + .el-button) {
    margin-left: 0;
  }
}

/* 单元格单行 + 省略号：长值不撑破行高（对齐参考实现的 td{white-space:nowrap}） */
.role-card :deep(.el-table .cell) {
  white-space: nowrap;
  text-overflow: ellipsis;
}

/* 冻结的操作列：左侧留分隔投影，横滑时读作「浮层」而不是被裁切 */
:deep(.el-table__cell.el-table-fixed-column--right) {
  border-left: 1px solid var(--tn-200);
  box-shadow: -6px 0 8px -8px var(--tn-400);
}
</style>
