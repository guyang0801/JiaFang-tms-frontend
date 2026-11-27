<script lang="ts" setup>
// 字典管理 · 双栏主从页（配方页：data-recipe 根容器 + 契约令牌/语义区 + 静态列常量）
// 口径来源：DESIGN.md §二/§三/§四/§六 + 产品需求-字典管理 V1.1（DEC-DICT-001~006）
// 双栏联动：点左栏类型行 → 右栏按 dictType 过滤刷新，不跳路由（DEC-DICT-005）
// 页面层只调用组件库登记件，禁裸 el-*（prototype_gate 第②层 BLOCK）
import { computed, onMounted, reactive, ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnColumnSetting } from '@/components/TnColumnSetting'
import { TnDialog } from '@/components/TnDialog'
import { TnPagination } from '@/components/TnPagination'
import { TnQueryDrawer } from '@/components/TnQueryDrawer'
import type { TnQueryField } from '@/components/TnQueryDrawer'
import { OP_DATE, OP_ENUM, OP_TEXT } from '@/components/TnQueryDrawer'
import { TnInput } from '@/components/TnInput'
import { TnSearch } from '@/components/TnSearch'
import { TnSelect } from '@/components/TnSelect'
import { TnStatusTag } from '@/components/TnStatusTag'
import { TnTable } from '@/components/TnTable'
import { TnTableToolbar } from '@/components/TnTableToolbar'
import type { TnToolbarAction } from '@/components/TnTableToolbar'
import * as DictApi from '@/api/system/dict'
import { useConfirm } from '@/hooks/web/useConfirm'
import { useExportTask } from '@/hooks/web/useExportTask'
import { formatDate } from '@/utils/formatTime'
import { defaultColumns, defaultDataColumns } from './dict-columns'
import { colorMetaOf, isPresetType, statusMetaOf, statusOptions } from './dict-options'
import DictForm from './DictForm.vue'
import DictDataForm from './DictDataForm.vue'
import DictDetail from './DictDetail.vue'
import DictExport from './DictExport.vue'

defineOptions({ name: 'SystemDict' })

const message = useMessage()

/* ---------- 左栏 · 字典类型 ---------- */
const typeLoading = ref(false)
const typeList = ref<any[]>([])
const typeTotal = ref(0)
const typePager = reactive({ pageNo: 1, pageSize: 10 })

const typeKeyword = ref('')
interface AdvCond {
  op: string
  value?: any
  value2?: any
}
const advancedConditions = reactive<Record<string, AdvCond>>({})

const formatTime = (value?: string | number) => (value ? formatDate(value, 'YYYY-MM-DD HH:mm') : '-')

/* ---------- 列定义与列设置（左右两栏各自一套；抽屉本体是登记件 TnColumnSetting） ---------- */
const buildColumnState = (source: any[]) => {
  const locked = source.filter((col: any) => !col.prop)
  const configurable = source
    .filter((col: any) => !!col.prop)
    .map((col: any) => ({ prop: col.prop, label: col.label, token: col.token }))
  const defaults = source
    .filter((col: any) => !!col.prop && col.visible !== false)
    .map((col: any) => col.prop)
  return { locked, configurable, defaults }
}

const typeColState = buildColumnState(defaultColumns)
const dataColState = buildColumnState(defaultDataColumns)

const typeColumnVisible = ref(false)
const typeVisibleProps = ref<string[]>([...typeColState.defaults])
const typeColumnOrder = ref<string[]>(typeColState.configurable.map((col: any) => col.prop))
const typeFixedProps = ref<Record<string, 'left' | 'right' | ''>>({})

const dataColumnVisible = ref(false)
const dataVisibleProps = ref<string[]>([...dataColState.defaults])
const dataColumnOrder = ref<string[]>(dataColState.configurable.map((col: any) => col.prop))
const dataFixedProps = ref<Record<string, 'left' | 'right' | ''>>({})

const buildVisibleColumns = (
  source: any[],
  state: ReturnType<typeof buildColumnState>,
  visible: string[],
  order: string[],
  fixed: Record<string, 'left' | 'right' | ''>
) => {
  const left: any[] = []
  const mid: any[] = []
  const right: any[] = []
  for (const prop of order) {
    if (!visible.includes(prop)) continue
    const col = source.find((c: any) => c.prop === prop)
    if (!col) continue
    const side = fixed[prop]
    const item = side ? { ...col, fixed: side } : { ...col, fixed: false }
    if (side === 'left') left.push(item)
    else if (side === 'right') right.push(item)
    else mid.push(item)
  }
  return [...state.locked, ...left, ...mid, ...right]
}

const typeVisibleColumns = computed(() =>
  buildVisibleColumns(defaultColumns, typeColState, typeVisibleProps.value, typeColumnOrder.value, typeFixedProps.value)
)
const dataVisibleColumns = computed(() =>
  buildVisibleColumns(defaultDataColumns, dataColState, dataVisibleProps.value, dataColumnOrder.value, dataFixedProps.value)
)

const onTypeColumnChange = (payload: {
  visible: string[]
  order: string[]
  fixed: Record<string, 'left' | 'right' | ''>
}) => {
  typeVisibleProps.value = payload.visible
  typeColumnOrder.value = payload.order
  typeFixedProps.value = payload.fixed || {}
}

const onDataColumnChange = (payload: {
  visible: string[]
  order: string[]
  fixed: Record<string, 'left' | 'right' | ''>
}) => {
  dataVisibleProps.value = payload.visible
  dataColumnOrder.value = payload.order
  dataFixedProps.value = payload.fixed || {}
}

/* ---------- 左栏 · 查询（关键字 + 高级搜索，登记件 TnSearch / TnQueryDrawer） ---------- */
const advancedVisible = ref(false)

const advFields = computed<TnQueryField[]>(() =>
  typeVisibleColumns.value
    .filter((c: any) => !!c.prop && c.prop !== 'id')
    .map((c: any) => {
      const key = c.prop as string
      if (key === 'status') {
        return { key, label: c.label, token: c.token, type: 'select' as const, options: statusOptions, operators: OP_ENUM }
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
        placeholder: '请输入'
      }
    })
)

const advLabelOf = (key: string) => advFields.value.find((f) => f.key === key)?.label || key
const advValueLabel = (key: string, value: any) =>
  key === 'status' ? statusMetaOf(Number(value)).label : String(value)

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
  handleTypeQuery()
}

const getTypeList = async () => {
  typeLoading.value = true
  try {
    const params: DictApi.DictTypePageReqVO = {
      pageNo: typePager.pageNo,
      pageSize: typePager.pageSize,
      keyword: typeKeyword.value || undefined,
      conditions: Object.entries(advancedConditions).map(([field, cond]) => ({
        field,
        op: cond.op,
        value: cond.value,
        value2: cond.value2
      }))
    }
    const data: any = await DictApi.getDictTypePage(params)
    // 预置锁定态按 type 推导（真接口无 preset 字段，DEC-DICT-004 口径与后端 DictConstants 一致）
    typeList.value = (data.list || []).map((row: any) => ({ ...row, preset: isPresetType(row.type) }))
    typeTotal.value = data.total || 0
    // 联动保持：当前选中类型被过滤掉时清空右栏；否则默认选中第一行
    if (selectedType.value && !typeList.value.some((row: any) => row.id === selectedType.value?.id)) {
      selectType(null)
    }
    if (!selectedType.value && typeList.value.length) {
      selectType(typeList.value[0])
    }
  } finally {
    typeLoading.value = false
  }
}

const handleTypeQuery = () => {
  typePager.pageNo = 1
  getTypeList()
}

const handleKeyword = (value: string) => {
  typeKeyword.value = value
  handleTypeQuery()
}

const onAdvancedSearch = (values: Record<string, AdvCond>) => {
  Object.keys(advancedConditions).forEach((k) => delete advancedConditions[k])
  Object.assign(advancedConditions, values)
  handleTypeQuery()
}

const resetQuery = () => {
  typeKeyword.value = ''
  Object.keys(advancedConditions).forEach((k) => delete advancedConditions[k])
  handleTypeQuery()
}

const onTypePageChange = (page: number) => {
  typePager.pageNo = page
  getTypeList()
}

const onTypeSizeChange = (size: number) => {
  typePager.pageSize = size
  typePager.pageNo = 1
  getTypeList()
}

/* ---------- 右栏 · 字典数据（随左栏选中类型联动） ---------- */
const selectedType = ref<any>(null)
const dataLoading = ref(false)
const dataList = ref<any[]>([])
const dataTotal = ref(0)
const dataPager = reactive({ pageNo: 1, pageSize: 10 })
const queryLabel = ref('')
const queryStatus = ref<number | ''>('')

const queryStatusOptions = [
  { label: '全部状态', value: '' },
  { label: '启用', value: 0 },
  { label: '停用', value: 1 }
]

const selectedTypeInfo = computed(() =>
  selectedType.value ? `${selectedType.value.name}（${selectedType.value.type}）` : ''
)

const selectType = (row: any) => {
  if (!row) {
    selectedType.value = null
    dataList.value = []
    dataTotal.value = 0
    return
  }
  if (selectedType.value?.id === row.id) return
  selectedType.value = row
  dataPager.pageNo = 1
  queryLabel.value = ''
  queryStatus.value = ''
  getDataList()
}

const getDataList = async () => {
  if (!selectedType.value) {
    dataList.value = []
    dataTotal.value = 0
    return
  }
  dataLoading.value = true
  try {
    const params: DictApi.DictDataPageReqVO = {
      pageNo: dataPager.pageNo,
      pageSize: dataPager.pageSize,
      dictType: selectedType.value.type,
      label: queryLabel.value || undefined,
      status: queryStatus.value === '' ? undefined : Number(queryStatus.value)
    }
    const data: any = await DictApi.getDictDataPage(params)
    // 预置锁定态随所属类型推导（DEC-DICT-004：预置类型下的值锁定 value/dictType）
    dataList.value = (data.list || []).map((row: any) => ({
      ...row,
      preset: isPresetType(row.dictType)
    }))
    dataTotal.value = data.total || 0
  } finally {
    dataLoading.value = false
  }
}

const handleDataQuery = () => {
  dataPager.pageNo = 1
  getDataList()
}

const resetDataQuery = () => {
  queryLabel.value = ''
  queryStatus.value = ''
  handleDataQuery()
}

const onDataPageChange = (page: number) => {
  dataPager.pageNo = page
  getDataList()
}

const onDataSizeChange = (size: number) => {
  dataPager.pageSize = size
  dataPager.pageNo = 1
  getDataList()
}

/* ---------- 工具条（登记件 TnTableToolbar）：两栏各自的主操作 ---------- */
const typeToolbarActions: TnToolbarAction[] = [
  { key: 'export', label: '导出', icon: 'ep:download', always: true }
]

const dataToolbarActions: TnToolbarAction[] = []

const onTypeToolbarAction = (key: string) => {
  if (key === 'create') openTypeCreate()
  if (key === 'export') handleExport()
}

const onDataToolbarAction = (key: string) => {
  if (key === 'create') openDataCreate()
}

/* ---------- 抽屉：类型表单 / 数据表单 / 详情 / 导出 ---------- */
const typeFormRef = ref()
const dataFormRef = ref()
const detailRef = ref()
const exportRef = ref()

const openTypeCreate = () => typeFormRef.value?.open('create')
const openTypeEdit = (row: any) => typeFormRef.value?.open('update', row)
const openTypeDetail = (row: any) => detailRef.value?.open(row, 'type')
const openDataCreate = () => {
  if (!selectedType.value) {
    message.warning('请先在左侧选择一个字典类型')
    return
  }
  if (selectedType.value.preset) {
    message.warning('系统预置字典不可新增键值（十二态与通用启停为固定口径）')
    return
  }
  dataFormRef.value?.open('create', selectedType.value)
}
const openDataEdit = (row: any) => dataFormRef.value?.open('update', row)
const openDataDetail = (row: any) => detailRef.value?.open(row, 'data')

/* ---------- 二次确认（启停/删除）：状态机在 useConfirm，弹窗是登记件 TnDialog ---------- */
const { confirmState, confirmLoading, askConfirm, closeConfirm, runConfirm } = useConfirm()
const exportTask = useExportTask<DictApi.DictTypePageReqVO>({
  submit: DictApi.createExportTask,
  query: DictApi.getExportTask,
  download: DictApi.downloadExportTask
})

const toggleTypeStatus = (row: any) => {
  const nextStatus = row.status === 0 ? 1 : 0
  const isStop = nextStatus === 1
  // 预置分级（DEC-DICT-007）：common_status 是全系统状态选项依赖源，禁停用；
  // tms_order_status 允许停用但必须二次确认并明示影响面
  if (isStop && row.preset && row.type === 'common_status') {
    message.warning('「通用启停」是用户/岗位/角色等菜单状态选项的依赖源，不可停用')
    return
  }
  askConfirm(
    isStop ? '停用字典类型' : '启用字典类型',
    isStop
      ? `停用「${row.name}」后，该类型下的字典值不再下发业务下拉${row.preset ? '；该类型为业务状态依赖源，全系统相关下拉将消失，请确认影响面' : '；已有单据回显不受影响'}。`
      : `启用「${row.name}」后，该类型下的字典值恢复下发业务下拉。`,
    async () => {
      await DictApi.updateDictType({ ...row, status: nextStatus } as any)
      message.success(isStop ? '字典类型已停用' : '字典类型已启用')
      await getTypeList()
    },
    isStop
  )
}

const removeType = async (row: any) => {
  await DictApi.deleteDictType(row.id)
  message.success('字典类型已删除')
  await getTypeList()
}

const askTypeDelete = (row: any) => {
  if (row.preset) {
    message.warning('系统预置字典不可删除，编码与键值已锁定')
    return
  }
  askConfirm(
    '删除字典类型',
    `删除「${row.name}」前请确认该类型下已无字典数据；删除后不可恢复、编码不回收。`,
    () => removeType(row)
  )
}

const toggleDataStatus = (row: any) => {
  const nextStatus = row.status === 0 ? 1 : 0
  const isStop = nextStatus === 1
  askConfirm(
    isStop ? '停用字典值' : '启用字典值',
    isStop
      ? `停用「${row.label}」后，业务下拉不再出现该选项；历史单据回显不受影响。`
      : `启用「${row.label}」后，业务下拉恢复该选项。`,
    async () => {
      await DictApi.updateDictData({ ...row, status: nextStatus } as any)
      message.success(isStop ? '字典值已停用' : '字典值已启用')
      await getDataList()
    },
    isStop
  )
}

const removeData = async (row: any) => {
  await DictApi.deleteDictData(row.id)
  message.success('字典值已删除')
  await getDataList()
}

const askDataDelete = (row: any) => {
  if (row.preset) {
    message.warning('系统预置值不可删除，只允许停用')
    return
  }
  askConfirm(
    '删除字典值',
    `删除「${row.label}」后不可恢复；若业务已引用该键值，请改为停用。`,
    () => removeData(row)
  )
}

/* ---------- 导出：公共 useExportTask → 后端异步任务 → 任务中心展示（DEC-DICT-006） ---------- */
const handleExport = () => {
  askConfirm(
    '导出当前筛选结果',
    '导出走任务中心异步生成 .xlsx（字典类型 + 各类型键值），完成后可在任务中心下载。',
    async () => {
      const params: DictApi.DictTypePageReqVO = {
        keyword: typeKeyword.value || undefined,
        conditions: Object.entries(advancedConditions).map(([field, cond]) => ({
          field,
          op: cond.op,
          value: cond.value,
          value2: cond.value2
        }))
      }
      await exportTask.submitExport(params, '字典清单.xlsx')
      exportRef.value?.open()
      message.success('导出任务已提交')
    },
    false
  )
}

onMounted(() => {
  getTypeList()
})
</script>

<template>
  <div class="app-container dict-page" data-recipe="dual-pane">
    <!-- 查询区：作用于左栏字典类型 -->
    <section class="dict-card dict-card--query" data-gate="dictSearch">
      <TnSearch
        keyword-hint="支持字典名称、类型编码，多个关键字用逗号分隔"
        :conditions="activeConditions"
        @search="handleKeyword"
        @advanced="advancedVisible = true"
        @reset="resetQuery"
        @remove-condition="removeCondition"
      />
    </section>

    <div class="dict-panes">
      <!-- 左栏：字典类型 -->
      <section class="dict-card dict-pane">
        <div class="dict-card-head">
          <div class="dict-card-title">
            全部字典类型
            <span class="dict-card-sub">共 <b>{{ typeTotal }}</b> 个类型</span>
          </div>
          <TnTableToolbar
            as-primary-bar
            :primary-action="{ key: 'create', label: '新增字典类型', icon: 'ep:plus' }"
            :selected-count="0"
            :actions="typeToolbarActions"
            data-gate="dictTypeCreate"
            data-covers="dictTypeColumns,dictTypeExport"
            @action="onTypeToolbarAction"
            @refresh="getTypeList"
            @export="handleExport"
            @columns="typeColumnVisible = true"
          />
        </div>

        <TnTable
          :columns="typeVisibleColumns"
          :data="typeList"
          :loading="typeLoading"
          row-key="id"
          :index-offset="(typePager.pageNo - 1) * typePager.pageSize"
          highlight-current-row
          :ops-width="148"
          ops-fixed="right"
          @row-click="selectType"
        >
          <template #empty>
            <div class="dict-empty">
              <p>暂无字典类型</p>
              <TnButton variant="primary" @click="openTypeCreate">新增字典类型</TnButton>
            </div>
          </template>
          <template #name="{ row }">
            <TnButton variant="text" class="dict-name-link" data-gate="dictTypeDetail" @click.stop="openTypeDetail(row)">
              {{ row.name }}
            </TnButton>
          </template>
          <template #type="{ row }">
            <span class="dict-type-code" data-token="type">
              {{ row.type }}
              <span v-if="row.preset" class="dict-preset-pill">预置</span>
            </span>
          </template>
          <template #status="{ row }">
            <TnStatusTag :tone="statusMetaOf(row.status).tone" :text="statusMetaOf(row.status).label" />
          </template>
          <template #createTime="{ row }">
            <span data-token="createTime">{{ formatTime(row.createTime) }}</span>
          </template>
          <template #creatorName="{ row }">
            <span data-token="creatorName">{{ row.creatorName || '-' }}</span>
          </template>
          <template #ops="{ row }">
            <div class="ops-cell">
              <TnButton variant="text" data-gate="dictTypeUpdate" @click.stop="openTypeEdit(row)">编辑</TnButton>
              <TnButton variant="text" data-gate="dictTypeToggle" @click.stop="toggleTypeStatus(row)">
                {{ row.status === 0 ? '停用' : '启用' }}
              </TnButton>
              <TnButton variant="text-danger" data-gate="dictTypeDelete" @click.stop="askTypeDelete(row)">删除</TnButton>
            </div>
          </template>
        </TnTable>

        <div class="dict-pager">
          <TnPagination
            :total="typeTotal"
            :page="typePager.pageNo"
            :page-size="typePager.pageSize"
            @update:page="onTypePageChange"
            @update:pageSize="onTypeSizeChange"
          />
        </div>
      </section>

      <!-- 右栏：字典数据（随左栏选中类型联动） -->
      <section class="dict-card dict-pane">
        <div class="dict-card-head">
          <div class="dict-card-title">
            字典数据
            <template v-if="selectedType">
              <span class="dict-card-sub">{{ selectedTypeInfo }}</span>
              <span class="dict-card-sub">共 <b>{{ dataTotal }}</b> 条</span>
            </template>
            <span v-else class="dict-card-sub">未选择类型</span>
          </div>
          <TnTableToolbar
            as-primary-bar
            :primary-action="{ key: 'create', label: '新增字典值', icon: 'ep:plus' }"
            :selected-count="0"
            :actions="dataToolbarActions"
            data-gate="dictDataCreate"
            data-covers="dictDataColumns"
            @action="onDataToolbarAction"
            @refresh="getDataList"
            @columns="dataColumnVisible = true"
          />
        </div>

        <div v-if="selectedType" class="dict-data-query">
          <TnInput
            v-model="queryLabel"
            class="dict-data-field"
            placeholder="按标签查询"
            clearable
            @keyup.enter="handleDataQuery"
          />
          <TnSelect
            v-model="queryStatus"
            class="dict-data-status"
            width="112px"
            :options="queryStatusOptions"
            placeholder="全部状态"
          />
          <TnButton @click="handleDataQuery">查询</TnButton>
          <TnButton variant="text" @click="resetDataQuery">重置</TnButton>
        </div>

        <TnTable
          :columns="dataVisibleColumns"
          :data="dataList"
          :loading="dataLoading"
          row-key="id"
          :index-offset="(dataPager.pageNo - 1) * dataPager.pageSize"
          :ops-width="148"
          ops-fixed="right"
        >
          <template #empty>
            <div class="dict-empty">
              <p>{{ selectedType ? '该类型下暂无字典值' : '请先在左侧选择一个字典类型' }}</p>
            </div>
          </template>
          <template #label="{ row }">
            <TnButton variant="text" class="dict-name-link" data-gate="dictDataDetail" @click="openDataDetail(row)">
              {{ row.label }}
            </TnButton>
          </template>
          <template #value="{ row }">
            <span data-token="value">{{ row.value }}</span>
            <span v-if="row.preset" class="dict-preset-pill">锁定</span>
          </template>
          <template #sort="{ row }">
            <span data-token="sort">{{ row.sort }}</span>
          </template>
          <template #queryStatus="{ row }">
            <TnStatusTag :tone="statusMetaOf(row.status).tone" :text="statusMetaOf(row.status).label" />
          </template>
          <template #colorType="{ row }">
            <span data-token="colorType">{{ colorMetaOf(row.colorType).label }}</span>
          </template>
          <template #dataCreateTime="{ row }">
            <span data-token="createTime">{{ formatTime(row.createTime) }}</span>
          </template>
          <template #dataCreatorName="{ row }">
            <span data-token="creatorName">{{ row.creatorName || '-' }}</span>
          </template>
          <template #ops="{ row }">
            <div class="ops-cell">
              <TnButton variant="text" data-gate="dictDataUpdate" @click="openDataEdit(row)">编辑</TnButton>
              <TnButton variant="text" data-gate="dictDataToggle" @click="toggleDataStatus(row)">
                {{ row.status === 0 ? '停用' : '启用' }}
              </TnButton>
              <TnButton variant="text-danger" data-gate="dictDataDelete" @click="askDataDelete(row)">删除</TnButton>
            </div>
          </template>
        </TnTable>

        <div class="dict-pager">
          <TnPagination
            :total="dataTotal"
            :page="dataPager.pageNo"
            :page-size="dataPager.pageSize"
            @update:page="onDataPageChange"
            @update:pageSize="onDataSizeChange"
          />
        </div>
      </section>
    </div>

    <!-- 高级搜索：登记件 TnQueryDrawer（左栏字典类型条件） -->
    <TnQueryDrawer
      :model-value="advancedVisible"
      title="高级搜索"
      :size="680"
      :column-count="1"
      :fields="advFields"
      :conditions="advConditions"
      tip="条件行随列设置可见列自适应，一字段一行；留空的条件不参与查询"
      data-gate="dictAdvanced"
      data-covers="status,createTime"
      @update:model-value="advancedVisible = $event"
      @search="onAdvancedSearch"
      @reset="resetQuery"
    />

    <!-- 列设置：登记件 TnColumnSetting（左右两栏各自一套） -->
    <TnColumnSetting
      :model-value="typeColumnVisible"
      :columns="typeColState.configurable"
      :visible="typeVisibleProps"
      :default-visible="typeColState.defaults"
      :fixed="typeFixedProps"
      @update:model-value="typeColumnVisible = $event"
      @change="onTypeColumnChange"
    />
    <TnColumnSetting
      :model-value="dataColumnVisible"
      :columns="dataColState.configurable"
      :visible="dataVisibleProps"
      :default-visible="dataColState.defaults"
      :fixed="dataFixedProps"
      @update:model-value="dataColumnVisible = $event"
      @change="onDataColumnChange"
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

    <!-- 表单 / 详情 / 导出抽屉 -->
    <DictForm ref="typeFormRef" @success="getTypeList" />
    <DictDataForm ref="dataFormRef" @success="getDataList" />
    <DictDetail ref="detailRef" />
    <DictExport ref="exportRef" :tasks="exportTask.tasks.value" :download-task="exportTask.downloadTask" />
  </div>
</template>

<style scoped lang="scss">
.dict-page {
  padding: var(--page-pad);
  background: var(--tn-050);
  font-family: var(--tn-font);
}

.dict-card {
  padding: 14px 16px;
  border: 1px solid var(--tn-200);
  border-radius: var(--tn-radius-lg);
  background: var(--tn-0);
  box-shadow: var(--shadow);
}

.dict-card--query {
  margin-bottom: 12px;
  padding: 12px 16px;
  box-shadow: none;
}

.dict-panes {
  display: grid;
  grid-template-columns: minmax(0, 11fr) minmax(0, 9fr);
  gap: 12px;
  align-items: start;
}

.dict-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
  flex-wrap: nowrap;
}

.dict-card-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  color: var(--tn-900);
  font-size: var(--fs-title);
  font-weight: 600;
  white-space: nowrap;

  &::before {
    content: '';
    width: 3px;
    height: 14px;
    border-radius: 1px;
    background: var(--tn-grad-brand);
  }
}

.dict-card-sub {
  color: var(--tn-600);
  font-size: var(--fs-mini);
  font-weight: 400;

  b {
    color: var(--tn-primary);
    font-weight: 600;
  }
}

.dict-data-query {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.dict-data-field {
  flex: 1;
}

.dict-data-status {
  width: 112px;
  flex: none;
}

.dict-empty {
  padding: 28px 0 22px;
  color: var(--tn-600);
  font-size: var(--fs-aux);

  p {
    margin: 0 0 12px;
  }
}

.dict-name-link {
  max-width: 148px;
  overflow: hidden;
  color: var(--tn-primary);
  text-overflow: ellipsis;
  white-space: nowrap;

  &:hover {
    text-decoration: underline;
  }
}

.dict-type-code {
  color: var(--tn-800);
  font-family: var(--tn-font-mono, monospace);
  font-size: var(--fs-aux);
}

.dict-preset-pill {
  display: inline-block;
  margin-left: 6px;
  padding: 1px 6px;
  border: 1px solid var(--tn-200);
  border-radius: 999px;
  background: var(--tn-050);
  color: var(--tn-600);
  font-size: var(--fs-mini);
  font-family: var(--tn-font);
  vertical-align: middle;
}

.dict-pager {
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

.dict-card :deep(.el-table .cell) {
  white-space: nowrap;
  text-overflow: ellipsis;
}

:deep(.el-table__row) {
  cursor: pointer;
}

:deep(.el-table__row.current-row) td {
  background: var(--tn-050);
}

:deep(.el-table__cell.el-table-fixed-column--right) {
  border-left: 1px solid var(--tn-200);
  box-shadow: -6px 0 8px -8px var(--tn-400);
}
</style>
