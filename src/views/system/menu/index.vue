<script lang="ts" setup>
// 菜单管理 · 列表页（配方页：data-recipe 根容器 + 契约令牌/语义区 + 静态列常量）
// 口径来源：产品需求-菜单管理 V1.0（DEC-MENU-001~004）+ DESIGN.md §三/§四/§六
// DEC-MENU-001：后端复用芋道原生 /system/menu/*，不新增接口；页面按项目 UI 正本重做装配
// DEC-MENU-004：树形表格整树加载不分页，TnPagination 本菜单不启用（契约 signature 已声明豁免）
// 页面层只调用组件库登记件，禁裸 el-*（prototype_gate 第②层 BLOCK）
import { computed, onMounted, reactive, ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnColumnSetting } from '@/components/TnColumnSetting'
import { TnDialog } from '@/components/TnDialog'
import { TnQueryDrawer } from '@/components/TnQueryDrawer'
import type { TnQueryField } from '@/components/TnQueryDrawer'
import { OP_ENUM, OP_TEXT } from '@/components/TnQueryDrawer'
import { TnSearch } from '@/components/TnSearch'
import { TnStatusTag } from '@/components/TnStatusTag'
import { TnTable } from '@/components/TnTable'
import { TnTableToolbar } from '@/components/TnTableToolbar'
import type { TnToolbarAction, TnToolbarPrimaryAction } from '@/components/TnTableToolbar'
import * as MenuApi from '@/api/system/menu'
import { useConfirm } from '@/hooks/web/useConfirm'
import { checkPermi } from '@/utils/permission'
import { formatDate } from '@/utils/formatTime'
import { commonStatusMetaOf, commonStatusOptions } from '@/constants/commonStatus'
import { defaultColumns } from './menu-columns'
import { menuTypeMetaOf, menuTypeOptions, MENU_TYPE_DIRECTORY, MENU_TYPE_MENU } from './menu-options'
import MenuForm from './MenuForm.vue'
import MenuDetail from './MenuDetail.vue'

defineOptions({ name: 'SystemMenu' })

const message = useMessage()

// 权限码沿用芋道 system:menu:*（DEC-MENU-001，不新增）
const canCreate = checkPermi(['system:menu:create'])
const canUpdate = checkPermi(['system:menu:update'])
const canDelete = checkPermi(['system:menu:delete'])

const loading = ref(false)
const allRows = ref<any[]>([])
const checkedIds = ref<number[]>([])

// 关键字 + 高级条件：高级字段随「列设置可见业务列」自适应，条件结构 { op, value }
const keyword = ref('')
interface AdvCond {
  op: string
  value?: any
  value2?: any
}
const advancedConditions = reactive<Record<string, AdvCond>>({})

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
      if (key === 'type') {
        return { key, label: c.label, token: c.token, type: 'select' as const, options: menuTypeOptions, operators: OP_ENUM }
      }
      if (key === 'status') {
        return { key, label: c.label, token: c.token, type: 'select' as const, options: commonStatusOptions, operators: OP_ENUM }
      }
      return { key, label: c.label, token: c.token, type: 'input' as const, operators: OP_TEXT, placeholder: '请输入' }
    })
)

const advLabelOf = (key: string) => advFields.value.find((f) => f.key === key)?.label || key
const advValueLabel = (key: string, value: any) => {
  if (key === 'type') return menuTypeMetaOf(Number(value)).label
  if (key === 'status') return commonStatusMetaOf(Number(value)).label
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
}

/* ---------- 菜单树：整树加载（DEC-MENU-004 不分页），关键字/条件做树节点过滤（命中节点及祖先链保留） ---------- */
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

const keywordHit = (row: any, words: string[]) => {
  if (!words.length) return true
  const haystack = [row.name, row.path, row.permission].filter(Boolean).join(' ')
  return words.some((w) => haystack.includes(w))
}

const condHit = (row: any) => {
  for (const [key, cond] of Object.entries(advancedConditions)) {
    const raw = row[key]
    if (cond.value === undefined || cond.value === '' || cond.value === null) continue
    if (key === 'type' || key === 'status') {
      if (cond.op === 'ne' ? Number(raw) === Number(cond.value) : Number(raw) !== Number(cond.value)) return false
      continue
    }
    const text = String(raw ?? '')
    if (cond.op === 'eq' ? text !== String(cond.value) : !text.includes(String(cond.value))) return false
  }
  return true
}

const filteredTree = computed(() => {
  const words = String(keyword.value || '')
    .split(/[,，]/)
    .map((w) => w.trim())
    .filter(Boolean)
  const hitIds = new Set<number>()
  // id -> 行 的 Map，避免祖先链回溯时逐行 find（3469 行规模下 O(n²) 会卡死主线程）
  const rowMap = new Map<number, any>()
  allRows.value.forEach((row) => rowMap.set(Number(row.id), row))
  const keepWithAncestors = (id: number) => {
    if (hitIds.has(id)) return
    hitIds.add(id)
    const row = rowMap.get(id)
    if (row && row.parentId) keepWithAncestors(Number(row.parentId))
  }
  allRows.value.forEach((row) => {
    if (keywordHit(row, words) && condHit(row)) keepWithAncestors(Number(row.id))
  })
  const kept = allRows.value.filter((row) => hitIds.has(Number(row.id)))
  return buildTree(kept)
})

const totalCount = computed(() => allRows.value.length)
const visibleCount = computed(() => {
  const count = (nodes: any[]): number => nodes.reduce((acc, n) => acc + 1 + count(n.children || []), 0)
  return count(filteredTree.value)
})

/* ---------- 展开/收起（DEC-MENU-004：树表交互；重设 key 让表格按新默认值重建） ---------- */
// 默认收起：真实库有数千节点，默认全展开会拖垮渲染（与芋道原生菜单页口径一致），需要时点「展开全部」
const expandAll = ref(false)
const expandKey = ref(0)
const toggleExpand = (all: boolean) => {
  expandAll.value = all
  expandKey.value += 1
}

/* ---------- 列表加载 ---------- */
const getList = async () => {
  loading.value = true
  try {
    allRows.value = (await MenuApi.getMenuList({})) as any[]
  } finally {
    loading.value = false
  }
}

const onSelectionChange = (rows: any[]) => {
  checkedIds.value = rows.map((row) => row.id)
}

/* ---------- 主操作按钮条（登记件 TnTableToolbar）：新增 | 展开收起 | 批量删除 | 列设置 刷新 ---------- */
const primaryAction = computed<TnToolbarPrimaryAction>(() => ({
  key: 'create',
  label: '新增菜单',
  icon: 'ep:plus',
  disabled: !canCreate
}))
const toolbarActions: TnToolbarAction[] = [
  { key: 'expand', label: '展开全部', icon: 'ep:expand', always: true },
  { key: 'collapse', label: '收起全部', icon: 'ep:fold', always: true },
  { key: 'delete', label: '批量删除', icon: 'ep:delete', variant: 'danger', always: false }
]

const onToolbarAction = (key: string) => {
  if (key === 'create') openCreate()
  else if (key === 'expand') toggleExpand(true)
  else if (key === 'collapse') toggleExpand(false)
  else if (key === 'delete') askDeleteBatch()
}

/* ---------- 抽屉：新增/编辑、详情 ---------- */
const formRef = ref()
const detailRef = ref()

const openCreate = (parentId?: number) => formRef.value?.open('create', undefined, parentId)
const openEdit = (row: any) => formRef.value?.open('update', row)
const openDetail = (row: any) => detailRef.value?.open(row)

const openChild = (row: any) => {
  if (Number(row.type) !== MENU_TYPE_DIRECTORY && Number(row.type) !== MENU_TYPE_MENU) {
    message.warning('按钮类型下不能再挂子级')
    return
  }
  openCreate(row.id)
}

/* ---------- 二次确认（启停/删除/批量删除）：状态机在 useConfirm，弹窗是登记件 TnDialog ---------- */
const { confirmState, confirmLoading, askConfirm, closeConfirm, runConfirm } = useConfirm()

const toggleStatus = (row: any) => {
  const nextStatus = row.status === 0 ? 1 : 0
  const isStop = nextStatus === 1
  askConfirm(
    isStop ? '停用菜单' : '启用菜单',
    isStop
      ? `停用「${row.name}」后，导航与角色分配/租户套餐的菜单树均不再出现该节点；配置保留，可随时启用。`
      : `启用「${row.name}」后，该菜单恢复下发。`,
    async () => {
      await MenuApi.updateMenu({ ...row, status: nextStatus } as any)
      message.success(isStop ? '菜单已停用' : '菜单已启用')
      await getList()
    },
    isStop
  )
}

const childCountOf = (id: number) => allRows.value.filter((row) => Number(row.parentId) === Number(id)).length

const askDelete = (row: any) => {
  if (childCountOf(row.id) > 0) {
    message.warning('存在子菜单，请先删除其下级节点')
    return
  }
  askConfirm(
    '删除菜单',
    `删除「${row.name}」不可恢复；若已被角色或租户套餐引用，服务端将拦截并返回引用清单（DEC-MENU-002）。`,
    async () => {
      await MenuApi.deleteMenu(row.id)
      message.success('菜单已删除')
      await getList()
    }
  )
}

const askDeleteBatch = () => {
  if (!checkedIds.value.length) {
    message.warning('请先勾选要删除的菜单')
    return
  }
  const ids = [...checkedIds.value]
  askConfirm(
    '批量删除菜单',
    `将先做预检再逐条删除选中的 ${ids.length} 个节点：有未勾选子菜单的节点预检拦截；被角色/租户套餐引用的节点由服务端拦截并返回引用清单。`,
    async () => {
      // 预检（本地）：子菜单未全部勾选的节点直接拦截，不发起请求
      const idSet = new Set(ids)
      const rowMap = new Map(allRows.value.map((row) => [Number(row.id), row]))
      const blocked = new Map<number, string>() // id -> 拦截原因
      for (const id of ids) {
        const childOutside = allRows.value.some(
          (row) => Number(row.parentId) === Number(id) && !idSet.has(Number(row.id))
        )
        if (childOutside) blocked.set(Number(id), `${rowMap.get(Number(id))?.name ?? id}：存在未勾选的子菜单，请先删除其下级节点`)
      }
      // 执行：子节点先删（深度降序），保证父节点删除时子菜单校验通过
      const depthOf = (id: number) => {
        let depth = 0
        let cur = rowMap.get(id)
        while (cur && Number(cur.parentId) !== 0) {
          depth++
          cur = rowMap.get(Number(cur.parentId))
        }
        return depth
      }
      const toDelete = ids.filter((id) => !blocked.has(Number(id))).sort((a, b) => depthOf(Number(b)) - depthOf(Number(a)))
      const failed = new Map<number, string>(blocked)
      for (const id of toDelete) {
        try {
          await MenuApi.deleteMenu(id)
        } catch (err: any) {
          // 服务端拦截（子菜单/角色引用/套餐引用）：记录原因继续处理其余节点
          failed.set(Number(id), `${rowMap.get(Number(id))?.name ?? id}：${err?.message ?? '删除失败'}`)
        }
      }
      checkedIds.value = []
      const deleted = toDelete.length - (failed.size - blocked.size)
      if (!failed.size) {
        message.success(`已删除 ${deleted} 个菜单`)
      } else {
        // 拦截原因可能有多条，用弹窗逐条展示，toast 只报 N/M 口径
        message.warning(`已删 ${deleted} 条，${failed.size} 条被拦截`)
        message.alertWarning(`已删 ${deleted} 条，${failed.size} 条被拦截：\n${[...failed.values()].join('\n')}`)
      }
      await getList()
    }
  )
}

onMounted(() => {
  getList()
})
</script>

<template>
  <div class="app-container menu-page" data-recipe="list-drawer">
    <!-- 查询区 -->
    <section class="menu-card menu-card--query" data-gate="menuSearch">
      <TnSearch
        keyword-hint="支持菜单名称、路由地址、权限标识，多个关键字用逗号分隔"
        :conditions="activeConditions"
        @search="keyword = $event"
        @advanced="advancedVisible = true"
        @reset="keyword = ''; Object.keys(advancedConditions).forEach((k) => delete advancedConditions[k])"
        @remove-condition="removeCondition"
      />
    </section>

    <!-- 列表：标题在左，主操作按钮同行在右；树表整树展示不分页（DEC-MENU-004） -->
    <section class="menu-card">
      <div class="menu-card-head">
        <div class="menu-card-title">
          全部菜单
          <span class="menu-card-sub">共 <b>{{ totalCount }}</b> 个节点</span>
          <span v-if="visibleCount !== totalCount" class="menu-card-selected">
            命中 <b>{{ visibleCount }}</b> 项
          </span>
          <span v-if="checkedIds.length" class="menu-card-selected">
            已选 <b>{{ checkedIds.length }}</b> 项
          </span>
        </div>
        <TnTableToolbar
          as-primary-bar
          :primary-action="primaryAction"
          :selected-count="checkedIds.length"
          :actions="toolbarActions"
          data-gate="menuCreate"
          data-covers="menuColumns"
          @action="onToolbarAction"
          @refresh="getList"
          @columns="columnVisible = true"
        />
      </div>

      <TnTable
        :key="expandKey"
        :columns="visibleColumns"
        :data="filteredTree"
        :loading="loading"
        row-key="id"
        :tree-props="{ children: 'children' }"
        :default-expand-all="expandAll"
        sticky-header
        :ops-width="226"
        ops-fixed="right"
        @selection-change="onSelectionChange"
      >
        <template #empty>
          <div class="menu-empty">
            <p>暂无菜单数据</p>
            <div class="menu-empty-actions">
              <TnButton v-if="canCreate" variant="primary" @click="openCreate()">新增菜单</TnButton>
            </div>
          </div>
        </template>
        <template #name="{ row }">
          <TnButton variant="text" class="menu-name-link" data-gate="menuDetail" :title="row.name" @click="openDetail(row)">
            <span class="menu-name-text">{{ row.name }}</span>
          </TnButton>
        </template>
        <template #type="{ row }">
          <TnStatusTag :tone="menuTypeMetaOf(row.type).tone" :text="menuTypeMetaOf(row.type).label" />
        </template>
        <template #icon="{ row }">
          <span data-token="icon">{{ row.icon || '-' }}</span>
        </template>
        <template #status="{ row }">
          <TnStatusTag :tone="commonStatusMetaOf(row.status).tone" :text="commonStatusMetaOf(row.status).label" />
        </template>
        <template #createTime="{ row }">
          <span data-token="createTime">{{ formatTime(row.createTime) }}</span>
        </template>
        <template #creatorName="{ row }">
          <span data-token="creatorName">{{ row.creatorName || '-' }}</span>
        </template>
        <template #ops="{ row }">
          <div class="ops-cell">
            <TnButton
              v-if="Number(row.type) !== 3 && canCreate"
              variant="text"
              data-gate="menuCreate"
              @click="openChild(row)"
            >
              新增下级
            </TnButton>
            <TnButton v-if="canUpdate" variant="text" data-gate="menuUpdate" @click="openEdit(row)">编辑</TnButton>
            <TnButton v-if="canUpdate" variant="text" data-gate="menuToggle" @click="toggleStatus(row)">
              {{ row.status === 0 ? '停用' : '启用' }}
            </TnButton>
            <TnButton v-if="canDelete" variant="text-danger" data-gate="menuDelete" @click="askDelete(row)">删除</TnButton>
          </div>
        </template>
      </TnTable>
    </section>

    <!-- 高级搜索：登记件 TnQueryDrawer，字段随可见列自适应 -->
    <TnQueryDrawer
      :model-value="advancedVisible"
      title="高级搜索"
      :size="680"
      :column-count="1"
      :fields="advFields"
      :conditions="advConditions"
      tip="条件行随列设置可见列自适应，一字段一行；留空的条件不参与查询"
      data-gate="menuAdvanced"
      data-covers="name,path,permission,type,status"
      @update:model-value="advancedVisible = $event"
      @search="
        (values) => {
          Object.keys(advancedConditions).forEach((k) => delete advancedConditions[k])
          Object.assign(advancedConditions, values)
        }
      "
      @reset="Object.keys(advancedConditions).forEach((k) => delete advancedConditions[k])"
    />

    <!-- 列设置：登记件 TnColumnSetting -->
    <TnColumnSetting
      :model-value="columnVisible"
      :columns="configurableColumns"
      :visible="visibleProps"
      :default-visible="defaultVisibleProps"
      :fixed="fixedProps"
      data-gate="menuColumns"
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

    <!-- 表单 / 详情抽屉 -->
    <MenuForm ref="formRef" :rows="allRows" @success="getList" />
    <MenuDetail ref="detailRef" :rows="allRows" />
  </div>
</template>

<style scoped lang="scss">
.menu-page {
  padding: var(--page-pad);
  background: var(--tn-050);
  font-family: var(--tn-font);
}

.menu-card {
  padding: 14px 16px;
  margin-bottom: 12px;
  border: 1px solid var(--tn-200);
  border-radius: var(--tn-radius-lg);
  background: var(--tn-0);
  box-shadow: var(--shadow);
}

.menu-card--query {
  padding: 12px 16px;
  box-shadow: none;
}

.menu-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
  flex-wrap: nowrap;
}

.menu-card-title {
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

.menu-card-sub,
.menu-card-selected {
  color: var(--tn-600);
  font-size: var(--fs-mini);
  font-weight: 400;

  b {
    color: var(--tn-primary);
    font-weight: 600;
  }
}

.menu-card-selected {
  padding-left: 8px;
  border-left: 1px solid var(--tn-200);
}

.menu-name-link {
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

.menu-name-text {
  display: block;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.menu-empty {
  padding: 28px 0 22px;
  color: var(--tn-600);
  font-size: var(--fs-aux);

  p {
    margin: 0 0 12px;
  }
}

.menu-empty-actions {
  display: flex;
  justify-content: center;
  gap: 8px;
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

.menu-card :deep(.el-table .cell) {
  white-space: nowrap;
  text-overflow: ellipsis;
}

:deep(.el-table__cell.el-table-fixed-column--right) {
  border-left: 1px solid var(--tn-200);
  box-shadow: -6px 0 8px -8px var(--tn-400);
}
</style>
