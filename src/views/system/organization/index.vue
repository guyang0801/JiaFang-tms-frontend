<script lang="ts" setup>
// 组织管理 · 列表页（配方页：data-recipe 根容器 + 契约令牌/语义区 + 静态列常量）
// 口径来源：产品需求-组织管理 V2.0（DEC-ORG-001~005）+ DESIGN.md §三/§四/§六
// 页面层只调用组件库登记件，禁裸 el-*（prototype_gate 第②层 BLOCK）
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnColumnSetting } from '@/components/TnColumnSetting'
import { TnDialog } from '@/components/TnDialog'
import { TnPagination } from '@/components/TnPagination'
import { TnQueryDrawer } from '@/components/TnQueryDrawer'
import type { TnQueryField } from '@/components/TnQueryDrawer'
import { OP_ENUM, OP_NUMBER, OP_TEXT } from '@/components/TnQueryDrawer'
import { TnSearch } from '@/components/TnSearch'
import { TnStatusTag } from '@/components/TnStatusTag'
import { TnTable } from '@/components/TnTable'
import { TnTableToolbar } from '@/components/TnTableToolbar'
import type { TnToolbarAction, TnToolbarPrimaryAction } from '@/components/TnTableToolbar'
import { TnOrgTree } from '@/components/TnOrgTree'
import { TnTreeSelect } from '@/components/TnTreeSelect'
import * as OrganizationApi from '@/api/system/organization'
import { useConfirm } from '@/hooks/web/useConfirm'
import { useExportTask } from '@/hooks/web/useExportTask'
import { checkPermi } from '@/utils/permission'
import { defaultColumns } from './organization-columns'
import { depthLabelOf, isRootOrg, MAX_ORG_DEPTH, statusMetaOf, statusOptions } from './organization-options'
import OrganizationForm from './OrganizationForm.vue'
import OrganizationDetail from './OrganizationDetail.vue'
import OrganizationImport from './OrganizationImport.vue'

defineOptions({ name: 'SystemOrganization' })

const message = useMessage()

// 权限码沿用芋道 system:dept:*（DEC-ORG-001，不新增）
const canCreate = checkPermi(['system:dept:create'])
const canUpdate = checkPermi(['system:dept:update'])
const canDelete = checkPermi(['system:dept:delete'])

const loading = ref(false)
const treeRows = ref<any[]>([])
const flatRows = ref<any[]>([])
const total = ref(0)
const selectedNodeKey = ref<number | null>(null)
const checkedIds = ref<number[]>([])
const pager = reactive({ pageNo: 1, pageSize: 10 })

const keyword = ref('')
interface AdvCond {
  op: string
  value?: any
  value2?: any
}
const advancedConditions = reactive<Record<string, AdvCond>>({})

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
const fixedProps = ref<Record<string, 'left' | 'right' | ''>>({})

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

/* ---------- 高级搜索（登记件 TnQueryDrawer，一字段一行带操作符） ---------- */
const advancedVisible = ref(false)

const advFields = computed<TnQueryField[]>(() =>
  visibleColumns.value
    .filter((c: any) => !!c.prop)
    .map((c: any) => {
      const key = c.prop as string
      if (key === 'status') {
        return { key, label: c.label, token: c.token, type: 'select' as const, options: statusOptions, operators: OP_ENUM }
      }
      if (key === 'depth' || key === 'sort') {
        return { key, label: c.label, token: c.token, type: 'number' as const, operators: OP_NUMBER }
      }
      return { key, label: c.label, token: c.token, type: 'input' as const, operators: OP_TEXT }
    })
)

const advLabelOf = (key: string) => advFields.value.find((f) => f.key === key)?.label || key
const advValueLabel = (key: string, value: any) => {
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

/* ---------- 组织树（treeRows 是完整导航树；flatRows 是当前查询结果） ---------- */
const buildTree = (source: any[]): any[] => {
  const map = new Map<number, any>()
  source.forEach((row) => map.set(Number(row.id), { ...row, children: [] }))
  const roots: any[] = []
  map.forEach((node) => {
    const parent = map.get(Number(node.parentId))
    if (parent) parent.children.push(node)
    else roots.push(node)
  })
  return roots
}

const treeData = computed(() => buildTree(treeRows.value))

const selectedNode = computed(() =>
  treeRows.value.find((row) => Number(row.id) === Number(selectedNodeKey.value))
)

const onSelectedNode = (node: any) => {
  selectedNodeKey.value = node?.id == null ? null : Number(node.id)
  // S5：右表后端分页 + parentScopeId 子树过滤，选中节点变更即重新查询
  pager.pageNo = 1
  getList()
}

const parentNameOf = (parentId: any) => {
  const parent = treeRows.value.find((row) => Number(row.id) === Number(parentId))
  return parent ? parent.name : '—'
}

watch(treeRows, (rows) => {
  if (selectedNodeKey.value && !rows.some((row) => Number(row.id) === Number(selectedNodeKey.value))) {
    selectedNodeKey.value = null
    pager.pageNo = 1
  }
})

/* ---------- 列表（S5：右表后端分页；树构建走全量，但服务端 PageParam 限 pageSize≤200，按 200 分页循环拉齐） ---------- */
const loadTree = async () => {
  const pageSize = 200
  const first: any = await OrganizationApi.getOrganizationPage({ pageNo: 1, pageSize })
  const list: any[] = first.list || []
  const pages = Math.ceil(Number(first.total || 0) / pageSize)
  for (let p = 2; p <= pages; p++) {
    const data: any = await OrganizationApi.getOrganizationPage({ pageNo: p, pageSize })
    list.push(...(data.list || []))
  }
  treeRows.value = list
}

const getList = async () => {
  loading.value = true
  try {
    const params: OrganizationApi.OrganizationPageReqVO = {
      pageNo: pager.pageNo,
      pageSize: pager.pageSize,
      keyword: keyword.value || undefined,
      parentScopeId: selectedNodeKey.value ?? undefined,
      conditions: Object.entries(advancedConditions).map(([field, cond]) => ({
        field,
        op: cond.op,
        value: cond.value,
        value2: cond.value2
      }))
    }
    const data: any = await OrganizationApi.getOrganizationPage(params)
    flatRows.value = data.list || []
    total.value = Number(data.total || 0)
  } finally {
    loading.value = false
  }
}

const refreshTreeAndList = async () => {
  await Promise.all([loadTree(), getList()])
}

const handleQuery = () => {
  pager.pageNo = 1
  getList()
}

const handleKeyword = (value: string) => {
  keyword.value = value
  handleQuery()
}

const onAdvancedSearch = (values: Record<string, AdvCond>) => {
  Object.keys(advancedConditions).forEach((k) => delete advancedConditions[k])
  Object.assign(advancedConditions, values)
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

/* ---------- 主操作按钮条（登记件 TnTableToolbar） ---------- */
// V2.1 口径：新增必须先在左侧树选中上级组织，未选中时主按钮置灰
const primaryAction = computed<TnToolbarPrimaryAction>(() => ({
  key: 'create',
  label: '新增组织',
  icon: 'ep:plus',
  disabled: !selectedNodeKey.value || !canCreate,
  disabledTip: '请先在左侧选择上级组织'
}))
const toolbarCandidates: TnToolbarAction[] = [
  { key: 'import', label: '导入', icon: 'ep:upload', always: true },
  { key: 'export', label: '导出', icon: 'ep:download', always: true },
  { key: 'delete', label: '批量删除', icon: 'ep:delete', variant: 'danger', always: false }
]
// S5：工具条按钮按权限码过滤（沿用 system:dept:*）
const toolbarActions = toolbarCandidates.filter(
  (action) =>
    (action.key !== 'import' || canCreate) && (action.key !== 'delete' || canDelete)
)

const onToolbarAction = (key: string) => {
  if (key === 'create') openCreate()
  else if (key === 'import') openImport()
  else if (key === 'export') handleExport()
  else if (key === 'delete') askDeleteBatch()
}

/* ---------- 抽屉：新增/编辑、详情、导入 ---------- */
const formRef = ref()
const detailRef = ref()
const importRef = ref()

// V2.1（DEC-ORG-006）：新增 = 在当前选中组织下增加子部门；未选中时拒绝（服务端要求父节点必填）
const openCreate = (parentId?: number) => {
  const pid = parentId ?? selectedNodeKey.value
  if (!pid) {
    message.warning('请先在左侧选择上级组织')
    return
  }
  const parent = treeRows.value.find((row) => Number(row.id) === Number(pid))
  if (Number(parent?.depth ?? 0) >= MAX_ORG_DEPTH) {
    message.warning(`最多支持 ${MAX_ORG_DEPTH} 级组织架构`)
    return
  }
  formRef.value?.open('create', undefined, pid)
}
const openEdit = (row: any) => formRef.value?.open('update', row)
const openDetail = (row: any) => detailRef.value?.open(row)
const openImport = () => importRef.value?.open('import')

const openChild = (row: any) => {
  if (Number(row.depth ?? 0) >= MAX_ORG_DEPTH) {
    message.warning(`最多支持 ${MAX_ORG_DEPTH} 级组织架构`)
    return
  }
  openCreate(row.id)
}

/* ---------- 移动（公共弹窗 TnDialog + 登记件 TnTreeSelect） ---------- */
const moveVisible = ref(false)
const moveRow = ref<any>(null)
const moveForm = reactive({ parentId: 0 })

const subtreeIds = (id: any): number[] => {
  const ids = [Number(id)]
  let changed = true
  while (changed) {
    changed = false
    for (const row of treeRows.value) {
      if (ids.includes(Number(row.parentId)) && !ids.includes(Number(row.id))) {
        ids.push(Number(row.id))
        changed = true
      }
    }
  }
  return ids
}

const subtreeHeight = (id: any): number => {
  const children = treeRows.value.filter((row) => Number(row.parentId) === Number(id))
  if (!children.length) return 0
  return 1 + Math.max(...children.map((row) => subtreeHeight(row.id)))
}

const moveTree = computed(() => {
  const excluded = new Set(moveRow.value ? subtreeIds(moveRow.value.id) : [])
  const source = treeRows.value.filter((row) => !excluded.has(Number(row.id)))
  // V2.1：树顶为系统预置 0 级根组织（真实节点），移动目标不含虚拟根
  return buildTree(source)
})

const openMove = (row: any) => {
  moveRow.value = row
  moveForm.parentId = row.parentId
  moveVisible.value = true
}

const confirmMove = async () => {
  const row = moveRow.value
  if (!row) return
  if (isRootOrg(row)) {
    message.warning('根组织为系统内置，不可移动')
    return
  }
  const parentId = Number(moveForm.parentId || 0)
  if (!parentId) {
    message.warning('组织必须挂在根组织之下')
    return
  }
  if (subtreeIds(row.id).includes(parentId)) {
    message.warning('不能将节点挂到自己的下级')
    return
  }
  const parent = treeRows.value.find((item) => Number(item.id) === parentId)
  const parentDepth = parent ? Number(parent.depth || 1) : 0
  if (parentDepth + 1 + subtreeHeight(row.id) > MAX_ORG_DEPTH) {
    message.warning(`最多支持 ${MAX_ORG_DEPTH} 级组织架构`)
    return
  }
  try {
    await OrganizationApi.moveOrganization(row.id, parentId)
    message.success('组织已移动')
    moveVisible.value = false
    await refreshTreeAndList()
  } catch {
    // 请求层已统一提示，页面不重复弹
  }
}

/* ---------- 二次确认（启停/删除/批量删除/导出）：状态机在 useConfirm，弹窗是 TnDialog ---------- */
const { confirmState, confirmLoading, askConfirm, closeConfirm, runConfirm } = useConfirm()

const toggleStatus = (row: any) => {
  const nextStatus = row.status === 1 ? 2 : 1
  const isStop = nextStatus === 2
  askConfirm(
    isStop ? '停用组织' : '启用组织',
    isStop
      ? `停用「${row.name}」后，该组织将不可选用；若该组织（含下级）挂有账号，服务端将拒绝停用并提示先处理账号。`
      : `启用「${row.name}」后，该组织恢复可用。`,
    async () => {
      await OrganizationApi.toggleOrganization(row.id, nextStatus)
      message.success(isStop ? '组织已停用' : '组织已启用')
      await refreshTreeAndList()
    },
    isStop
  )
}

const askDelete = (row: any) => {
  askConfirm(
    '删除组织',
    `删除「${row.name}」将连同其整棵子树一并移除；组织编码不回收，操作写审计。`,
    async () => {
      await OrganizationApi.deleteOrganization(row.id)
      message.success('组织及下级节点已删除')
      await refreshTreeAndList()
    }
  )
}

const askDeleteBatch = () => {
  if (!checkedIds.value.length) {
    message.warning('请先勾选要删除的组织')
    return
  }
  const ids = [...checkedIds.value]
  askConfirm(
    '批量删除组织',
    `将逐条校验并删除选中的 ${ids.length} 个节点及其子树；跨租户节点会被拒绝并写审计。`,
    async () => {
      for (const id of ids) await OrganizationApi.deleteOrganization(id)
      checkedIds.value = []
      message.success('批量删除已完成')
      await refreshTreeAndList()
    }
  )
}

/* ---------- 导出：公共 useExportTask → 后端异步任务 → 任务中心 ---------- */
const exportTask = useExportTask<OrganizationApi.OrganizationPageReqVO>({
  submit: OrganizationApi.createOrganizationExportTask,
  query: OrganizationApi.getOrganizationExportTask,
  download: OrganizationApi.downloadOrganizationExportTask
})

const handleExport = () => {
  askConfirm(
    '导出当前租户组织树',
    '导出走任务中心异步生成 .xlsx，仅含当前租户，完成后可在任务中心下载。',
    async () => {
      // 导出全量由服务端 fetcher 置 PAGE_SIZE_NONE，前端不再传超大 pageSize（PageParam 上限 200）
      const params: OrganizationApi.OrganizationPageReqVO = {
        pageNo: 1,
        pageSize: 10,
        keyword: keyword.value || undefined,
        conditions: Object.entries(advancedConditions).map(([field, cond]) => ({
          field,
          op: cond.op,
          value: cond.value,
          value2: cond.value2
        }))
      }
      const task = await exportTask.submitExport(params, '组织管理.xlsx')
      importRef.value?.addTask(task)
      importRef.value?.open('task')
      message.success('导出任务已提交')
    },
    false
  )
}

onMounted(() => {
  refreshTreeAndList()
})
</script>

<template>
  <div class="app-container organization-page" data-recipe="list-drawer">
    <div class="organization-layout">
      <div class="organization-side">
        <section class="organization-card organization-card--tree">
          <TnOrgTree
            :data="treeData"
            :selected-key="selectedNodeKey"
            title="组织导航"
            empty-text="当前租户暂无组织节点"
            @update:selected-key="onSelectedNode"
            @node-click="onSelectedNode"
          />
        </section>
      </div>

      <div class="organization-main">
        <section class="organization-card organization-card--query" data-gate="orgSearch">
      <TnSearch
        keyword-hint="支持组织名称、组织编码，多个关键字用逗号分隔"
        :conditions="activeConditions"
        @search="handleKeyword"
        @advanced="advancedVisible = true"
        @reset="resetQuery"
        @remove-condition="removeCondition"
      />
    </section>

    <section class="organization-card">
      <div class="organization-card-head">
        <div class="organization-card-title">
          {{ selectedNode?.name || '全部组织' }}
          <span class="organization-card-sub">共 <b>{{ total }}</b> 个节点</span>
          <span v-if="checkedIds.length" class="organization-card-selected">
            已选 <b>{{ checkedIds.length }}</b> 项
          </span>
        </div>
        <TnTableToolbar
          as-primary-bar
          :primary-action="primaryAction"
          :selected-count="checkedIds.length"
          :actions="toolbarActions"
          show-import
          show-export
          data-gate="orgCreate"
          data-covers="orgImport,orgExport"
          @action="onToolbarAction"
          @refresh="getList"
          @import="openImport"
          @export="handleExport"
          @columns="columnVisible = true"
        />
      </div>

      <TnTable
        :columns="visibleColumns"
        :data="flatRows"
        :loading="loading"
        row-key="id"
        sticky-header
        :ops-width="286"
        ops-fixed="right"
        @selection-change="onSelectionChange"
      >
        <template #empty>
          <div class="organization-empty">
            <p>当前租户暂无组织节点</p>
            <div class="organization-empty-actions">
              <TnButton v-if="canCreate" variant="primary" @click="openCreate()">新增组织</TnButton>
              <TnButton v-if="canCreate" @click="openImport">导入组织</TnButton>
            </div>
          </div>
        </template>
        <template #name="{ row }">
          <TnButton
            variant="text"
            class="organization-name-link"
            data-gate="orgDetail"
            :title="row.name"
            @click="openDetail(row)"
          >
            <span class="organization-name-text">{{ row.name }}</span>
          </TnButton>
        </template>
        <template #parentId="{ row }">{{ parentNameOf(row.parentId) }}</template>
        <template #depth="{ row }">{{ depthLabelOf(row.depth) }}</template>
        <template #status="{ row }">
          <TnStatusTag :tone="statusMetaOf(row.status).tone" :text="statusMetaOf(row.status).label" />
        </template>
        <template #ops="{ row }">
          <div class="ops-cell">
            <TnButton
              v-if="Number(row.depth ?? 0) < MAX_ORG_DEPTH && canCreate"
              variant="text"
              data-gate="orgCreate"
              @click="openChild(row)"
            >
              新增下级
            </TnButton>
            <TnButton
              v-if="canUpdate"
              v-hasPermi="['system:dept:update']"
              variant="text"
              data-gate="orgUpdate"
              @click="openEdit(row)"
            >
              编辑
            </TnButton>
            <TnButton
              v-if="!isRootOrg(row) && canUpdate"
              v-hasPermi="['system:dept:update']"
              variant="text"
              data-gate="orgMove"
              @click="openMove(row)"
            >
              移动
            </TnButton>
            <TnButton
              v-if="!isRootOrg(row) && canUpdate"
              v-hasPermi="['system:dept:update']"
              variant="text"
              data-gate="orgToggle"
              @click="toggleStatus(row)"
            >
              {{ row.status === 1 ? '停用' : '启用' }}
            </TnButton>
            <TnButton
              v-if="!isRootOrg(row) && canDelete"
              v-hasPermi="['system:dept:delete']"
              variant="text-danger"
              data-gate="orgDelete"
              @click="askDelete(row)"
            >
              删除
            </TnButton>
          </div>
        </template>
      </TnTable>

      <div class="organization-pager">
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
    </div>

    <TnQueryDrawer
      :model-value="advancedVisible"
      title="高级搜索"
      :size="680"
      :column-count="1"
      :fields="advFields"
      :conditions="advConditions"
      tip="条件行随列设置可见列自适应，一字段一行、不可增删；留空的条件不参与查询"
      data-gate="orgAdvanced"
      data-covers="name,code,parentId,sort,depth,status,leader,remark"
      @update:model-value="advancedVisible = $event"
      @search="onAdvancedSearch"
      @reset="resetQuery"
    />

    <TnColumnSetting
      :model-value="columnVisible"
      :columns="configurableColumns"
      :visible="visibleProps"
      :default-visible="defaultVisibleProps"
      :fixed="fixedProps"
      data-gate="orgColumns"
      @update:model-value="columnVisible = $event"
      @change="onColumnChange"
    />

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

    <TnDialog
      :model-value="moveVisible"
      title="移动组织节点"
      width="480px"
      data-gate="orgMove"
      @update:model-value="moveVisible = $event"
    >
      <p class="move-tip">选择新的父节点；不能挂到自身或下级节点，移动后整棵子树深度重算。</p>
      <TnTreeSelect
        v-model="moveForm.parentId"
        :data="moveTree"
        :props="{ label: 'name', children: 'children' }"
        node-key="id"
        check-strictly
        filterable
        placeholder="请选择新的父节点"
      />
      <template #footer>
        <div class="drawer-foot">
          <TnButton @click="moveVisible = false">取 消</TnButton>
          <TnButton variant="primary" @click="confirmMove">确 定</TnButton>
        </div>
      </template>
    </TnDialog>

    <OrganizationForm ref="formRef" :nodes="treeRows" @success="refreshTreeAndList" />
    <OrganizationDetail ref="detailRef" :nodes="treeRows" />
    <OrganizationImport ref="importRef" :download-task="exportTask.downloadTask" @success="refreshTreeAndList" />
  </div>
</template>

<style scoped lang="scss">
.organization-page {
  padding: var(--page-pad);
  background: var(--tn-050);
  font-family: var(--tn-font);
}

.organization-layout {
  display: grid;
  grid-template-columns: 268px minmax(0, 1fr);
  gap: 12px;
  align-items: start;
}

.organization-side {
  min-width: 0;
}

.organization-card--tree {
  height: calc(100vh - 130px);
  margin-bottom: 0;
  overflow: hidden;
}

.organization-main {
  min-width: 0;
}

.organization-card {
  padding: 14px 16px;
  margin-bottom: 12px;
  border: 1px solid var(--tn-200);
  border-radius: var(--tn-radius-lg);
  background: var(--tn-0);
  box-shadow: var(--shadow);
}

.organization-card--query {
  padding: 12px 16px;
  box-shadow: none;
}

.organization-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
  flex-wrap: nowrap;
}

.organization-card-title {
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

.organization-card-sub,
.organization-card-selected {
  color: var(--tn-600);
  font-size: var(--fs-mini);
  font-weight: 400;

  b {
    color: var(--tn-primary);
    font-weight: 600;
  }
}

.organization-card-selected {
  padding-left: 8px;
  border-left: 1px solid var(--tn-200);
}

.el-button.organization-name-link {
  display: inline-flex;
  max-width: 164px;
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

.organization-name-text {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.organization-empty {
  padding: 28px 0 22px;
  color: var(--tn-600);
  font-size: var(--fs-aux);

  p {
    margin: 0 0 12px;
  }
}

.organization-empty-actions {
  display: flex;
  justify-content: center;
  gap: 8px;
}

.organization-pager {
  display: flex;
  justify-content: flex-end;
  margin-top: 14px;
}

.drawer-foot {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.confirm-text,
.move-tip {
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

.organization-card :deep(.el-table .cell) {
  white-space: nowrap;
  text-overflow: ellipsis;
}

:deep(.el-table__cell.el-table-fixed-column--right) {
  border-left: 1px solid var(--tn-200);
  box-shadow: -6px 0 8px -8px var(--tn-400);
}

@media (max-width: 1366px) {
  .organization-layout {
    grid-template-columns: 240px minmax(0, 1fr);
  }

  .organization-card-head {
    flex-wrap: wrap;
    align-items: flex-start;
    gap: 8px 12px;
  }
}

@media (max-width: 992px) {
  .organization-layout {
    grid-template-columns: minmax(0, 1fr);
  }

  .organization-card--tree {
    height: auto;
    max-height: 360px;
  }
}
</style>
