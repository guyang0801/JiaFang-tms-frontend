<script lang="ts" setup>
// 单据编号规则 · 列表页（配方页：data-recipe 根容器 + 契约令牌/语义区 + 静态列常量）
// 口径来源：DESIGN.md §二/§三/§四/§六 + 产品需求-单据编号规则 V1.0（DEC-NR-001~004）
// Tn 单列表页：编号规则是被业务模块依赖的底座配置，只增改启停、禁删除（DEC-NR-003）
// 页面层只调用组件库登记件，禁裸 el-*；导出走任务中心异步能力（useExportTask）
import { computed, onMounted, reactive, ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnColumnSetting } from '@/components/TnColumnSetting'
import { TnDialog } from '@/components/TnDialog'
import { TnPagination } from '@/components/TnPagination'
import { TnQueryDrawer } from '@/components/TnQueryDrawer'
import type { TnQueryField } from '@/components/TnQueryDrawer'
import { OP_DATE, OP_ENUM, OP_TEXT } from '@/components/TnQueryDrawer'
import { TnSearch } from '@/components/TnSearch'
import { TnStatusTag } from '@/components/TnStatusTag'
import { TnTable } from '@/components/TnTable'
import { TnTableToolbar } from '@/components/TnTableToolbar'
import type { TnToolbarAction } from '@/components/TnTableToolbar'
import * as NoRuleApi from '@/api/system/no-rule'
import { useConfirm } from '@/hooks/web/useConfirm'
import { useExportTask } from '@/hooks/web/useExportTask'
import { formatDate } from '@/utils/formatTime'
import { defaultColumns } from './no-rule-columns'
import { commonStatusMetaOf, commonStatusOptions } from '@/constants/commonStatus'
import NoRuleForm from './NoRuleForm.vue'
import NoRuleDetail from './NoRuleDetail.vue'
import NoRuleExport from './NoRuleExport.vue'

defineOptions({ name: 'SystemNoRule' })

const message = useMessage()

const loading = ref(false)
const list = ref<any[]>([])
const total = ref(0)

const pager = reactive({ pageNo: 1, pageSize: 10 })

// 关键字 + 高级条件：高级字段随「列设置可见业务列」自适应，条件结构 { op, value }
const keyword = ref('')
interface AdvCond {
  op: string
  value?: any
  value2?: any
}
const advancedConditions = reactive<Record<string, AdvCond>>({})

// 契约字段枚举选项（DEC-NR-001/004：段序固定、规则类型本期锁 BILL）
const ruleTypeOptions = [{ label: '单据编号', value: 'BILL' }]
const includeCompanyOptions = [
  { label: '含公司段', value: 1 },
  { label: '不含', value: 0 }
]
const dateFormatOptions = [
  { label: 'yyyyMMdd（每日重置）', value: 'yyyyMMdd' },
  { label: 'yyyyMM（每月重置）', value: 'yyyyMM' },
  { label: 'yyyy（每年重置）', value: 'yyyy' }
]
const separatorOptions = [
  { label: '无分隔符', value: 'none' },
  { label: '-（连字符）', value: '-' }
]

const labelOf = (options: { label: string; value: any }[], value: any) =>
  options.find((o) => o.value === value)?.label ?? String(value ?? '-')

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

/* ---------- 高级搜索（抽屉本体为登记件 TnQueryDrawer，字段随可见业务列自适应） ---------- */
const advancedVisible = ref(false)

const advFields = computed<TnQueryField[]>(() =>
  visibleColumns.value
    .filter((c: any) => !!c.prop && c.prop !== 'creatorName') // 操作人不参与高级搜索（契约 in_search: false）
    .map((c: any) => {
      const key = c.prop as string
      if (key === 'status') {
        return { key, label: c.label, token: c.token, type: 'select' as const, options: commonStatusOptions, operators: OP_ENUM }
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
  key === 'status' ? commonStatusMetaOf(Number(value)).label : String(value)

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
const buildConditions = () =>
  Object.entries(advancedConditions).map(([field, cond]) => ({
    field,
    op: cond.op,
    value: cond.value,
    value2: cond.value2
  }))

const getList = async () => {
  loading.value = true
  try {
    const params: NoRuleApi.NoRulePageReqVO = {
      pageNo: pager.pageNo,
      pageSize: pager.pageSize,
      keyword: keyword.value || undefined,
      conditions: buildConditions()
    }
    const data: any = await NoRuleApi.getNoRulePage(params)
    list.value = data.list || []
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

/* ---------- 主操作按钮条（登记件 TnTableToolbar）：新增 | 导出 | 列设置 刷新；禁删除（DEC-NR-003） ---------- */
const primaryAction = { key: 'create', label: '新增规则', icon: 'ep:plus' }
const toolbarActions: TnToolbarAction[] = [{ key: 'export', label: '导出', icon: 'ep:download', always: true }]

const onToolbarAction = (key: string) => {
  if (key === 'create') openCreate()
  else if (key === 'export') handleExport()
}

/* ---------- 抽屉：新增/编辑、详情、导出任务中心 ---------- */
const formRef = ref()
const detailRef = ref()
const exportRef = ref()

const openCreate = () => formRef.value?.open('create')
const openEdit = (row: any) => formRef.value?.open('update', row)
const openDetail = (row: any) => detailRef.value?.open(row)

/* ---------- 二次确认（启停）：状态机在 useConfirm，弹窗是登记件 TnDialog ---------- */
const { confirmState, confirmLoading, askConfirm, closeConfirm, runConfirm } = useConfirm()

const toggleStatus = (row: any) => {
  const nextStatus = row.status === 0 ? 1 : 0
  const isStop = nextStatus === 1
  askConfirm(
    isStop ? '停用规则' : '启用规则',
    isStop
      ? `停用「${row.name}」后，该类型新单据取号将报"编号规则已停用"错误；请确认无业务单据再停用。`
      : `启用「${row.name}」后，该类型单据建单即按当前规则取号。`,
    async () => {
      await NoRuleApi.updateNoRule({ ...row, status: nextStatus } as any)
      message.success(isStop ? '规则已停用' : '规则已启用')
      await getList()
    },
    isStop
  )
}

/* ---------- 导出：公共 useExportTask → 后端异步任务 → 任务中心展示（禁前端同步导出） ---------- */
const exportTask = useExportTask<NoRuleApi.NoRulePageReqVO>({
  submit: NoRuleApi.createExportTask,
  query: NoRuleApi.getExportTask,
  download: NoRuleApi.downloadExportTask
})

const handleExport = () => {
  askConfirm(
    '导出当前筛选结果',
    '导出走任务中心异步生成 .xlsx，完成后可在任务中心下载。',
    async () => {
      const params: NoRuleApi.NoRulePageReqVO = {
        pageNo: 1,
        pageSize: 10000,
        keyword: keyword.value || undefined,
        conditions: buildConditions()
      }
      await exportTask.submitExport(params, '单据编号规则.xlsx')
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
  <div class="app-container no-rule-page" data-recipe="list-drawer">
    <!-- 查询区 -->
    <section class="nr-card nr-card--query" data-gate="noRuleSearch">
      <TnSearch
        keyword-hint="支持单据类型编码、名称，多个关键字用逗号分隔"
        :conditions="activeConditions"
        @search="handleKeyword"
        @advanced="advancedVisible = true"
        @reset="resetQuery"
        @remove-condition="removeCondition"
      />
    </section>

    <!-- 列表：标题在左，主操作按钮同行在右（新增 | 导出 | 列设置 刷新） -->
    <section class="nr-card">
      <div class="nr-card-head">
        <div class="nr-card-title">
          全部编号规则
          <span class="nr-card-sub">共 <b>{{ total }}</b> 条规则</span>
        </div>
        <TnTableToolbar
          as-primary-bar
          :primary-action="primaryAction"
          :actions="toolbarActions"
          show-export
          data-gate="noRuleCreate"
          data-covers="noRuleExport,noRuleColumns"
          @action="onToolbarAction"
          @refresh="getList"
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
        :ops-width="120"
        ops-fixed="right"
      >
        <template #empty>
          <div class="nr-empty">
            <p>暂无编号规则</p>
            <div class="nr-empty-actions">
              <TnButton variant="primary" @click="openCreate">新增规则</TnButton>
            </div>
          </div>
        </template>
        <template #name="{ row }">
          <TnButton variant="text" class="nr-name-link" data-gate="noRuleDetail" @click="openDetail(row)">
            {{ row.name }}
          </TnButton>
        </template>
        <template #ruleType="{ row }">
          <span data-token="ruleType">{{ labelOf(ruleTypeOptions, row.ruleType) }}</span>
        </template>
        <template #includeCompany="{ row }">
          <span data-token="includeCompany">{{ Number(row.includeCompany) === 1 ? '含公司段' : '不含' }}</span>
        </template>
        <template #separator="{ row }">
          <span data-token="separator">{{ row.separator === '-' ? '-' : '无' }}</span>
        </template>
        <template #serialNext="{ row }">
          <span data-token="serialNext">{{ row.serialNext ?? '-' }}</span>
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
            <TnButton variant="text" data-gate="noRuleUpdate" @click="openEdit(row)">编辑</TnButton>
            <TnButton variant="text" data-gate="noRuleToggle" @click="toggleStatus(row)">
              {{ row.status === 0 ? '停用' : '启用' }}
            </TnButton>
          </div>
        </template>
      </TnTable>

      <div class="nr-pager">
        <TnPagination
          :total="total"
          :page="pager.pageNo"
          :page-size="pager.pageSize"
          @update:page="onPageChange"
          @update:pageSize="onSizeChange"
        />
      </div>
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
      data-gate="noRuleAdvanced"
      @update:model-value="advancedVisible = $event"
      @search="onAdvancedSearch"
      @reset="resetQuery"
    />

    <!-- 列设置：登记件 TnColumnSetting -->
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

    <!-- 表单 / 详情 / 导出任务中心抽屉 -->
    <NoRuleForm ref="formRef" @success="getList" />
    <NoRuleDetail ref="detailRef" />
    <NoRuleExport ref="exportRef" :tasks="exportTask.tasks.value" :download-task="exportTask.downloadTask" />
  </div>
</template>

<style scoped lang="scss">
.no-rule-page {
  padding: var(--page-pad);
  background: var(--tn-050);
  font-family: var(--tn-font);
}

.nr-card {
  padding: 14px 16px;
  margin-bottom: 12px;
  border: 1px solid var(--tn-200);
  border-radius: var(--tn-radius-lg);
  background: var(--tn-0);
  box-shadow: var(--shadow);
}

.nr-card--query {
  padding: 12px 16px;
  box-shadow: none;
}

.nr-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
  flex-wrap: nowrap;
}

.nr-card-title {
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

.nr-card-sub {
  color: var(--tn-600);
  font-size: var(--fs-mini);
  font-weight: 400;

  b {
    color: var(--tn-primary);
    font-weight: 600;
  }
}

.nr-empty {
  padding: 28px 0 22px;
  color: var(--tn-600);
  font-size: var(--fs-aux);

  p {
    margin: 0 0 12px;
  }
}

.nr-empty-actions {
  display: flex;
  justify-content: center;
  gap: 8px;
}

.nr-name-link {
  max-width: 148px;
  overflow: hidden;
  color: var(--tn-primary);
  text-overflow: ellipsis;
  white-space: nowrap;

  &:hover {
    text-decoration: underline;
  }
}

.nr-pager {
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

.nr-card :deep(.el-table .cell) {
  white-space: nowrap;
  text-overflow: ellipsis;
}

:deep(.el-table__cell.el-table-fixed-column--right) {
  border-left: 1px solid var(--tn-200);
  box-shadow: -6px 0 8px -8px var(--tn-400);
}
</style>
