<script lang="ts" setup>
// 用户管理 · 列表页（配方页：data-recipe 根容器 + 契约令牌/语义区 + 静态列常量）
// 口径来源：DESIGN.md §二/§三/§四/§六 + 产品需求-用户管理 V1.0（DEC-013/014/015）
// 页面层只调用组件库登记件，禁裸 el-*；导出走任务中心异步能力（useExportTask）
import { computed, onMounted, reactive, ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnColumnSetting } from '@/components/TnColumnSetting'
import { TnDialog } from '@/components/TnDialog'
import { TnOrgTree } from '@/components/TnOrgTree'
import { TnPagination } from '@/components/TnPagination'
import { TnQueryDrawer } from '@/components/TnQueryDrawer'
import type { TnQueryField } from '@/components/TnQueryDrawer'
import { OP_DATE, OP_ENUM, OP_TEXT } from '@/components/TnQueryDrawer'
import { TnSearch } from '@/components/TnSearch'
import { TnStatusTag } from '@/components/TnStatusTag'
import { TnTable } from '@/components/TnTable'
import { TnTableToolbar } from '@/components/TnTableToolbar'
import type { TnToolbarAction } from '@/components/TnTableToolbar'
import * as UserApi from '@/api/system/user'
import * as DeptApi from '@/api/system/dept'
import * as PostApi from '@/api/system/post'
import * as RoleApi from '@/api/system/role'
import { useConfirm } from '@/hooks/web/useConfirm'
import { useExportTask } from '@/hooks/web/useExportTask'
import { formatDate } from '@/utils/formatTime'
import { defaultColumns } from './user-columns'
import UserFormTn from './UserFormTn.vue'
import UserDetailTn from './UserDetailTn.vue'
import UserImportTn from './UserImportTn.vue'

defineOptions({ name: 'SystemUser' })

const message = useMessage()

const loading = ref(false)
const list = ref<any[]>([])
const total = ref(0)
const checkedIds = ref<number[]>([])

const pager = reactive({ pageNo: 1, pageSize: 10 })

// 关键字 + 高级条件：高级字段随「列设置可见业务列」自适应，条件结构 { op, value }
const keyword = ref('')
// 左侧组织树选中节点：null=全部；过滤参数 S5 对齐后端查询条件
const selectedDeptId = ref<number | null>(null)
interface AdvCond {
  op: string
  value?: any
  value2?: any
}
const advancedConditions = reactive<Record<string, AdvCond>>({})

// 契约字段下拉选项：S5 起接真实精简接口（组织/岗位/角色），不再静态写死
interface LabelOption {
  label: string
  value: number
}
const deptOptions = ref<LabelOption[]>([])
const postOptions = ref<LabelOption[]>([])
const roleOptions = ref<LabelOption[]>([])

// 左树数据：公共件 TnOrgTree（labelKey=name、childrenKey=children）
interface OrgTreeNode {
  id: number
  name: string
  children?: OrgTreeNode[]
}
const orgTreeData = ref<OrgTreeNode[]>([])

const buildDeptTree = (rows: any[]): OrgTreeNode[] => {
  const flat = rows.map((row) => ({ id: row.id, name: row.name, parentId: row.parentId ?? 0 }))
  const byId = new Map<number, OrgTreeNode>()
  flat.forEach((row) => byId.set(row.id, { id: row.id, name: row.name }))
  const top: OrgTreeNode[] = []
  flat.forEach((row) => {
    const parent = byId.get(row.parentId)
    const node = byId.get(row.id) as OrgTreeNode
    if (parent) {
      parent.children = parent.children || []
      parent.children.push(node)
    } else {
      top.push(node)
    }
  })
  return top
}

const loadMetaOptions = async () => {
  try {
    const [depts, posts, roles] = await Promise.all([
      DeptApi.getSimpleDeptList(),
      PostApi.getSimplePostList(),
      RoleApi.getSimpleRoleList()
    ])
    deptOptions.value = (depts || []).map((row: any) => ({ label: row.name, value: row.id }))
    postOptions.value = (posts || []).map((row: any) => ({ label: row.name, value: row.id }))
    roleOptions.value = (roles || []).map((row: any) => ({ label: row.name, value: row.id }))
    orgTreeData.value = buildDeptTree(depts || [])
  } catch {
    // 精简列表拉取失败不阻塞列表主流程；选项留空时下拉显示原始 id
  }
}
const statusOptions = [
  { label: '启用', value: 0 },
  { label: '停用', value: 1 }
]
const accountOptions = [
  { label: '内部账号', value: 1 },
  { label: '承运商账号', value: 2 }
]
const lockOptions = [
  { label: '正常', value: 0 },
  { label: '已锁定', value: 1 }
]

// 后端 VO 为 camelCase，列表统一归一到契约 snake_case 字段后再进模板
// creator/updater：S5 后端 UserRespVO 补字段，当前后端不返回则显示 '-'
const normalizeRow = (row: any) => ({
  ...row,
  dept_id: row.dept_id ?? row.deptId,
  post_ids: row.post_ids ?? row.postIds ?? [],
  role_ids: row.role_ids ?? row.roleIds ?? [],
  expire_time: row.expire_time ?? (row.expireTime ? formatDate(row.expireTime, 'YYYY-MM-DD') : '2099-12-31'),
  account_type: row.account_type ?? row.accountType ?? 1,
  lock_status: row.lock_status ?? row.lockStatus ?? 0,
  create_time: row.create_time ?? row.createTime,
  creator: row.creator ?? '-'
})

const deptLabel = (value: any) => deptOptions.value.find((o) => o.value === value)?.label || '-'
const postLabels = (values: any[]) =>
  (values || []).map((v) => postOptions.value.find((o) => o.value === v)?.label || v).join('、') || '-'
const roleLabels = (values: any[]) =>
  (values || []).map((v) => roleOptions.value.find((o) => o.value === v)?.label || v).join('、') || '-'

const statusMeta = (value: any) =>
  Number(value) === 0 ? { label: '启用', tone: 'success' } : { label: '停用', tone: 'info' }
const accountMeta = (value: any) =>
  Number(value) === 1 ? { label: '内部账号', tone: 'neutral' } : { label: '承运商账号', tone: 'warning' }
const lockMeta = (value: any) =>
  Number(value) === 1 ? { label: '已锁定', tone: 'warning' } : { label: '正常', tone: 'success' }

const formatTime = (value?: string | number) => (value ? formatDate(value, 'YYYY-MM-DD HH:mm') : '-')
const formatDay = (value?: string | number) => (value ? formatDate(value, 'YYYY-MM-DD') : '长期')

/* ---------- 必填校验唯一来源：契约 required=true 的四个字段（配方页 rules 由 index 下发） ---------- */
const formRules = {
  username: [{ required: true, message: '请输入账号', trigger: 'blur' }],
  nickname: [{ required: true, message: '请输入姓名', trigger: 'blur' }],
  mobile: [
    { required: true, message: '请输入手机号', trigger: 'blur' },
    { pattern: /^1\d{10}$/, message: '手机号须为 11 位数字', trigger: 'blur' }
  ],
  status: [{ required: true, message: '请选择状态', trigger: 'change' }]
}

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
// 业务列自定义冻结：锁定列之外，其余列可自行选择冻结左/右（默认全不冻结）
const fixedProps = ref<Record<string, 'left' | 'right' | ''>>({})

// 列设置只改显隐/顺序/冻结，列对象（宽度/插槽/token）仍来自 columns.ts 同一个来源
// 冻结列必须按「左冻结 → 普通 → 右冻结」入列，否则表格固定列会错位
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

const advFields = computed<TnQueryField[]>(() =>
  visibleColumns.value
    .filter((c: any) => !!c.prop && c.prop !== 'creator') // 操作人不参与高级搜索（契约 in_search: none）
    .map((c: any) => {
      const key = c.prop as string
      if (key === 'dept_id') {
        return { key, label: c.label, token: c.token, type: 'select' as const, options: deptOptions.value, operators: OP_ENUM }
      }
      if (key === 'role_ids') {
        return { key, label: c.label, token: c.token, type: 'select' as const, options: roleOptions.value, operators: OP_ENUM }
      }
      if (key === 'status') {
        return { key, label: c.label, token: c.token, type: 'select' as const, options: statusOptions, operators: OP_ENUM }
      }
      if (key === 'account_type') {
        return { key, label: c.label, token: c.token, type: 'select' as const, options: accountOptions, operators: OP_ENUM }
      }
      if (key === 'lock_status') {
        return { key, label: c.label, token: c.token, type: 'select' as const, options: lockOptions, operators: OP_ENUM }
      }
      if (key === 'expire_time' || key === 'create_time') {
        return { key, label: c.label, token: c.token, type: 'date' as const, operators: OP_DATE, placeholder: '请选择日期' }
      }
      return {
        key,
        label: c.label,
        token: c.token,
        type: 'input' as const,
        operators: OP_TEXT,
        placeholder: key === 'mobile' ? '11 位手机号' : '请输入'
      }
    })
)

const advLabelOf = (key: string) => advFields.value.find((f) => f.key === key)?.label || key
const advValueLabel = (key: string, value: any) => {
  if (key === 'dept_id') return deptLabel(value)
  if (key === 'role_ids') return roleLabels(Array.isArray(value) ? value : [value])
  if (key === 'status') return statusMeta(value).label
  if (key === 'account_type') return accountMeta(value).label
  if (key === 'lock_status') return lockMeta(value).label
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
const getList = async () => {
  loading.value = true
  try {
    const params: any = {
      pageNo: pager.pageNo,
      pageSize: pager.pageSize,
      keyword: keyword.value || undefined,
      deptId: selectedDeptId.value || undefined,
      conditions: Object.entries(advancedConditions).map(([field, cond]) => ({
        field,
        op: cond.op,
        value: cond.value,
        value2: cond.value2
      }))
    }
    const data: any = await UserApi.getUserPage(params)
    list.value = (data.list || []).map(normalizeRow)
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

/* ---------- 主操作按钮条（登记件 TnTableToolbar）：新增 | 批量开号 导出 批量删除 | 列设置 刷新，同行不换行 ---------- */
const primaryAction = { key: 'create', label: '新增账号', icon: 'ep:plus' }
const toolbarActions: TnToolbarAction[] = [
  { key: 'import', label: '批量开号', icon: 'ep:upload', always: true },
  { key: 'export', label: '导出', icon: 'ep:download', always: true },
  { key: 'delete', label: '批量删除', icon: 'ep:delete', variant: 'danger', always: false }
]

const onToolbarAction = (key: string) => {
  if (key === 'create') openCreate()
  else if (key === 'import') openImport()
  else if (key === 'export') handleExport()
  else if (key === 'delete') askDeleteBatch()
}

// 左侧组织树选中：切节点回到第一页
// TnOrgTree select 事件带节点对象；选中键由 v-model:selectedKey 同步，这里只管查询
const onOrgSelect = () => {
  handleQuery()
}

const resetOrgFilter = () => {
  selectedDeptId.value = null
  handleQuery()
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

/* ---------- 抽屉：新增/编辑、详情、导入 ---------- */
const formRef = ref()
const detailRef = ref()
const importRef = ref()

const openCreate = () => formRef.value?.open('create')
const openEdit = (row: any) => formRef.value?.open('update', row)
const openDetail = (row: any) => detailRef.value?.open(row)
const openImport = () => importRef.value?.open('import')

/* ---------- 二次确认（启停/删除/批量删除）：状态机在 useConfirm，弹窗是登记件 TnDialog ---------- */
const { confirmState, confirmLoading, askConfirm, closeConfirm, runConfirm } = useConfirm()

const toggleStatus = (row: any) => {
  const nextStatus = row.status === 0 ? 1 : 0
  const isStop = nextStatus === 1
  askConfirm(
    isStop ? '停用账号' : '启用账号',
    isStop
      ? `停用「${row.username}」后，该账号 token 立即失效、无法登录；到期回收也按停用处理。`
      : `启用「${row.username}」后，该账号即可用「租户编码+账号+密码」登录。`,
    async () => {
      await UserApi.updateUserStatus(row.id, nextStatus)
      message.success(isStop ? '账号已停用' : '账号已启用')
      await getList()
    },
    isStop
  )
}

const removeOne = async (row: any) => {
  await UserApi.deleteUser(row.id)
  message.success('账号已逻辑删除')
  await getList()
}

const askDelete = (row: any) => {
  askConfirm(
    '删除账号',
    `删除「${row.username}」后：列表移除、账号不回收、历史审计署名保留；不可恢复。`,
    () => removeOne(row)
  )
}

const askDeleteBatch = () => {
  if (!checkedIds.value.length) {
    message.warning('请先勾选要删除的账号')
    return
  }
  const ids = [...checkedIds.value]
  askConfirm(
    '批量删除账号',
    `将删除选中的 ${ids.length} 个账号：逻辑删除、账号不回收、历史审计署名保留。`,
    async () => {
      await UserApi.deleteUserList(ids)
      checkedIds.value = []
      message.success('批量删除已提交')
      await getList()
    }
  )
}

/* ---------- 重置密码：一键重置为全局初始密码，仅二次确认（DEC-015/016） ---------- */
// S5 服务端化：前端只传 id，服务端读 USER_INIT_PASSWORD_KEY 落库，明文不出后端（G-U07）
const askResetPwd = (row: any) => {
  askConfirm(
    '重置密码',
    `将「${row.username}」的密码重置为系统全局初始密码；重置后立即生效，不发送通知，用户首次登录后自行改密。`,
    async () => {
      await UserApi.resetUserPassword(row.id)
      message.success(`「${row.username}」的密码已重置为初始密码`)
    }
  )
}

/* ---------- 导出：公共 useExportTask → 后端异步任务 → 任务中心展示（禁前端同步导出） ---------- */
const exportTask = useExportTask<any>({
  submit: UserApi.createExportTask,
  query: UserApi.getExportTask,
  download: UserApi.downloadExportTask
})

const handleExport = () => {
  askConfirm(
    '导出当前筛选结果',
    '导出走任务中心异步生成 .xlsx，完成后可在任务中心下载。',
    async () => {
      const params: any = {
        pageNo: 1,
        pageSize: 10000,
        keyword: keyword.value || undefined,
        deptId: selectedDeptId.value || undefined,
        conditions: Object.entries(advancedConditions).map(([field, cond]) => ({
          field,
          op: cond.op,
          value: cond.value,
          value2: cond.value2
        }))
      }
      const task = await exportTask.submitExport(params, '用户列表.xlsx')
      importRef.value?.addTask(task)
      importRef.value?.open('task')
      message.success('导出任务已提交')
    },
    false
  )
}

onMounted(() => {
  getList()
  loadMetaOptions()
})
</script>

<template>
  <div class="app-container user-page" data-recipe="list-drawer">
    <!-- 查询区 -->
    <section class="user-card user-card--query" data-gate="userSearch">
      <TnSearch
        keyword-hint="支持账号、姓名、手机号，多个关键字用逗号分隔"
        :conditions="activeConditions"
        @search="handleKeyword"
        @advanced="advancedVisible = true"
        @reset="resetQuery"
        @remove-condition="removeCondition"
      />
    </section>

    <!-- 主体：左组织树（公共件 TnOrgTree，左树右表）+ 右列表 -->
    <div class="user-body">
      <div class="org-tree-wrap">
        <TnOrgTree
          :selected-key="selectedDeptId"
          :data="orgTreeData"
          title="组织架构"
          node-key="id"
          label-key="name"
          @update:selected-key="selectedDeptId = $event"
          @select="onOrgSelect"
        />
        <TnButton variant="text" class="org-tree-reset" @click="resetOrgFilter">查看全部账号</TnButton>
      </div>

      <!-- 列表：标题在左，全部主操作按钮同行在右（新增 | 批量开号 导出 批量删除 | 列设置 刷新） -->
      <section class="user-card user-card--list">
        <div class="user-card-head">
          <div class="user-card-title">
            全部账号
            <span class="user-card-sub">共 <b>{{ total }}</b> 个账号</span>
            <span v-if="selectedDeptId" class="user-card-selected">已按组织过滤</span>
            <span v-if="checkedIds.length" class="user-card-selected">
              已选 <b>{{ checkedIds.length }}</b> 项
            </span>
          </div>
          <!-- 主按钮条为登记件 TnTableToolbar，契约门闩用 data-covers 显式委派 -->
          <TnTableToolbar
            as-primary-bar
            :primary-action="primaryAction"
            :selected-count="checkedIds.length"
            :actions="toolbarActions"
            show-import
            show-export
            data-gate="userCreate"
            data-covers="userImport,userExport,userColumns"
            @action="onToolbarAction"
            @refresh="getList"
            @import="openImport"
            @export="handleExport"
            @columns="columnVisible = true"
          />
        </div>

      <TnTable
        :columns="visibleColumns"
        :data="list"
        :loading="loading"
        row-key="id"
        sticky-header
        :ops-width="228"
        ops-fixed="right"
        @selection-change="onSelectionChange"
      >
        <template #empty>
          <div class="user-empty">
            <p>暂无账号数据</p>
            <div class="user-empty-actions">
              <TnButton variant="primary" @click="openCreate">新增账号</TnButton>
              <TnButton @click="openImport">批量开号</TnButton>
            </div>
          </div>
        </template>
        <template #username="{ row }">
          <TnButton variant="text" class="user-name-link" data-gate="userDetail" @click="openDetail(row)">
            <span class="user-name-text" data-token="username">{{ row.username }}</span>
          </TnButton>
        </template>
        <template #nickname="{ row }"><span data-token="nickname">{{ row.nickname }}</span></template>
        <template #mobile="{ row }"><span data-token="mobile">{{ row.mobile }}</span></template>
        <template #dept_id="{ row }"><span data-token="dept_id">{{ deptLabel(row.dept_id) }}</span></template>
        <template #post_ids="{ row }"><span data-token="post_ids">{{ postLabels(row.post_ids) }}</span></template>
        <template #role_ids="{ row }"><span data-token="role_ids">{{ roleLabels(row.role_ids) }}</span></template>
        <template #status="{ row }">
          <TnStatusTag data-token="status" :tone="statusMeta(row.status).tone" :text="statusMeta(row.status).label" />
        </template>
        <template #expire_time="{ row }">
          <span data-token="expire_time">{{ row.expire_time ? formatDay(row.expire_time) : '长期' }}</span>
        </template>
        <template #account_type="{ row }">
          <TnStatusTag plain data-token="account_type" :tone="accountMeta(row.account_type).tone" :text="accountMeta(row.account_type).label" />
        </template>
        <template #lock_status="{ row }">
          <TnStatusTag plain data-token="lock_status" :tone="lockMeta(row.lock_status).tone" :text="lockMeta(row.lock_status).label" />
        </template>
        <template #create_time="{ row }">
          <span data-token="create_time">{{ formatTime(row.create_time) }}</span>
        </template>
        <template #creator="{ row }">
          <span data-token="creator">{{ row.creator || '-' }}</span>
        </template>
        <template #ops="{ row }">
          <div class="ops-cell">
            <TnButton variant="text" data-gate="userUpdate" @click="openEdit(row)">编辑</TnButton>
            <TnButton variant="text" data-gate="userResetPwd" @click="askResetPwd(row)">重置密码</TnButton>
            <TnButton variant="text" data-gate="userToggle" @click="toggleStatus(row)">
              {{ row.status === 0 ? '停用' : '启用' }}
            </TnButton>
            <TnButton variant="text-danger" data-gate="userDelete" @click="askDelete(row)">删除</TnButton>
          </div>
        </template>
      </TnTable>

      <div class="user-pager">
        <TnPagination
          :total="total"
          :page="pager.pageNo"
          :page-size="pager.pageSize"
          @update:page="onPageChange"
          @update:pageSize="onSizeChange"
        />
      </div>
      </section>
    </div>

    <!-- 高级搜索：登记件 TnQueryDrawer 的操作符模式，字段随可见列自适应、一字段一行 -->
    <TnQueryDrawer
      :model-value="advancedVisible"
      title="高级搜索"
      :size="680"
      :column-count="1"
      :fields="advFields"
      :conditions="advConditions"
      tip="条件行随列设置可见列自适应，一字段一行、不可增删；留空的条件不参与查询"
      data-gate="userAdvanced"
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

    <!-- 重置密码改为二次确认（useConfirm），不再有手动输入密码的弹窗 -->

    <!-- 表单 / 详情 / 导入 -->
    <UserFormTn ref="formRef" :rules="formRules" :dept-options="deptOptions" :post-options="postOptions" :role-options="roleOptions" @success="getList" />
    <UserDetailTn ref="detailRef" :dept-options="deptOptions" :post-options="postOptions" :role-options="roleOptions" />
    <UserImportTn ref="importRef" :download-task="exportTask.downloadTask" />
  </div>
</template>

<style scoped lang="scss">
.user-page {
  padding: var(--page-pad);
  background: var(--tn-050);
  font-family: var(--tn-font);
}

.user-card {
  padding: 14px 16px;
  margin-bottom: 12px;
  border: 1px solid var(--tn-200);
  border-radius: var(--tn-radius-lg);
  background: var(--tn-0);
  box-shadow: var(--shadow);
}

.user-card--query {
  padding: 12px 16px;
  box-shadow: none;
}

/* 左树 + 右列表：窄屏堆叠 */
.user-body {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}

.org-tree-wrap {
  display: flex;
  flex: none;
  flex-direction: column;
  gap: 4px;
  width: 236px;

  :deep(.tn-org-tree) {
    flex: 1;
    min-height: 0;
  }
}

.org-tree-reset {
  align-self: center;
}

.user-card--list {
  flex: 1;
  min-width: 0;
}

@media (max-width: 1366px) {
  .user-body {
    flex-direction: column;
    align-items: stretch;
  }

  .org-tree-wrap {
    width: 100%;
  }

  .user-card--list {
    width: 100%;
  }
}

.user-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
  flex-wrap: nowrap;
}

.user-card-title {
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

.user-card-sub {
  color: var(--tn-600);
  font-size: var(--fs-mini);
  font-weight: 400;

  b {
    color: var(--tn-primary);
    font-weight: 600;
  }
}

.user-card-selected {
  padding-left: 8px;
  border-left: 1px solid var(--tn-200);
  color: var(--tn-primary);
  font-size: var(--fs-mini);
  font-weight: 400;

  b {
    font-weight: 600;
  }
}

.el-button.user-name-link {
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

.user-name-text {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.user-empty {
  padding: 28px 0 22px;
  color: var(--tn-600);
  font-size: var(--fs-aux);

  p {
    margin: 0 0 12px;
  }
}

.user-empty-actions {
  display: flex;
  justify-content: center;
  gap: 8px;
}

@media (max-width: 1366px) {
  .user-card-head {
    flex-wrap: wrap;
    align-items: flex-start;
    gap: 8px 12px;
  }
}

.user-pager {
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
  margin: 0 0 10px;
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
.user-card :deep(.el-table .cell) {
  white-space: nowrap;
  text-overflow: ellipsis;
}

/* 冻结的操作列：左侧留分隔投影，横滑时读作「浮层」而不是被裁切 */
:deep(.el-table__cell.el-table-fixed-column--right) {
  border-left: 1px solid var(--tn-200);
  box-shadow: -6px 0 8px -8px var(--tn-400);
}
</style>
