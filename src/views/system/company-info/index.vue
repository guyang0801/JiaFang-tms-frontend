<script lang="ts" setup>
// 企业信息管理 · 列表页（配方页：data-recipe 根容器 + 契约令牌/语义区 + 静态列常量）
// 口径来源：DESIGN.md §二/§三/§四/§六 + 产品需求-企业信息管理 V1.0（DEC-CI-001~004）
// 页面层只调用组件库登记件，禁裸 el-*（prototype_gate 第②层 BLOCK）
// 范围：无导入导出/状态机（PRD §8、§13）；高级搜索走登记件 TnQueryDrawer（DEC-CI-006）；删除走红字二次确认
import { computed, onMounted, reactive, ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnColumnSetting } from '@/components/TnColumnSetting'
import { TnDialog } from '@/components/TnDialog'
import { TnPagination } from '@/components/TnPagination'
import { TnQueryDrawer } from '@/components/TnQueryDrawer'
import type { TnQueryField } from '@/components/TnQueryDrawer'
import { OP_DATE, OP_TEXT } from '@/components/TnQueryDrawer'
import { TnSearch } from '@/components/TnSearch'
import { TnTable } from '@/components/TnTable'
import { TnTableToolbar } from '@/components/TnTableToolbar'
import type { TnToolbarAction } from '@/components/TnTableToolbar'
import * as CompanyInfoApi from '@/api/system/company-info'
import { useConfirm } from '@/hooks/web/useConfirm'
import { formatDate } from '@/utils/formatTime'
import { defaultColumns } from './company-info-columns'
import CompanyInfoForm from './CompanyInfoForm.vue'
import CompanyInfoDetail from './CompanyInfoDetail.vue'

defineOptions({ name: 'SystemCompanyInfo' })

const message = useMessage()

const loading = ref(false)
const list = ref<any[]>([])
const total = ref(0)
const checkedIds = ref<number[]>([])

const pager = reactive({ pageNo: 1, pageSize: 10 })

// 关键字：按企业名称/编码，多个关键字逗号分隔（服务端模糊匹配）
const keyword = ref('')
// 高级条件：字段随「列设置可见业务列」自适应，条件结构 { op, value }（DEC-CI-006）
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

/* ---------- 高级搜索（抽屉本体为登记件 TnQueryDrawer，字段随可见业务列自适应） ---------- */
const advancedVisible = ref(false)

const advFields = computed<TnQueryField[]>(() =>
  visibleColumns.value
    .filter((c: any) => !!c.prop)
    // 更新人（updaterName）不参与高级筛选：库中 updater 存用户编号，按昵称筛选语义不成立（后端白名单外忽略）
    .filter((c: any) => c.prop !== 'updaterName')
    .map((c: any) => {
      const key = c.prop as string
      if (key === 'updateTime') {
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
const advValueLabel = (_key: string, value: any) => String(value)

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

const onAdvancedSearch = (values: Record<string, AdvCond>) => {
  Object.keys(advancedConditions).forEach((k) => delete advancedConditions[k])
  Object.assign(advancedConditions, values)
  handleQuery()
}

/* ---------- 列表 ---------- */
const getList = async () => {
  loading.value = true
  try {
    const params: CompanyInfoApi.CompanyInfoPageReqVO & { conditions?: any[] } = {
      pageNo: pager.pageNo,
      pageSize: pager.pageSize,
      keyword: keyword.value || undefined,
      conditions: Object.entries(advancedConditions).map(([field, cond]) => ({
        field,
        op: cond.op,
        value: cond.value,
        value2: cond.value2
      }))
    }
    const data: any = await CompanyInfoApi.getCompanyInfoPage(params)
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

const resetQuery = () => {
  keyword.value = ''
  Object.keys(advancedConditions).forEach((k) => delete advancedConditions[k])
  handleQuery()
}

/* ---------- 主操作按钮条（登记件 TnTableToolbar）：新增 | 批量删除 | 列设置 刷新 ---------- */
const primaryAction = { key: 'create', label: '新增企业', icon: 'ep:plus' }
const toolbarActions: TnToolbarAction[] = [
  { key: 'delete', label: '批量删除', icon: 'ep:delete', variant: 'danger', always: false }
]

const onToolbarAction = (key: string) => {
  if (key === 'create') openCreate()
  else if (key === 'delete') askDeleteBatch()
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

/* ---------- 表单 / 详情抽屉 ---------- */
const formRef = ref()
const detailRef = ref()

const openCreate = () => formRef.value?.open('create')
const openEdit = (row: any) => formRef.value?.open('update', row)
const openDetail = (row: any) => detailRef.value?.open(row)

/* ---------- 二次确认（删除/批量删除）：状态机在 useConfirm，弹窗是登记件 TnDialog ---------- */
const { confirmState, confirmLoading, askConfirm, closeConfirm, runConfirm } = useConfirm()

const removeOne = async (row: any) => {
  await CompanyInfoApi.deleteCompanyInfo(row.id)
  message.success('企业档案已删除')
  await getList()
}

const askDelete = (row: any) => {
  askConfirm(
    '删除企业档案',
    `删除「${row.name}」后：列表移除、不可恢复；企业编码 ${row.code} 不回收，请确认无下游引用。`,
    () => removeOne(row),
    true
  )
}

const askDeleteBatch = () => {
  if (!checkedIds.value.length) {
    message.warning('请先勾选要删除的企业档案')
    return
  }
  const ids = [...checkedIds.value]
  askConfirm(
    '批量删除企业档案',
    `将删除选中的 ${ids.length} 条企业档案：列表移除、不可恢复；编码不回收。`,
    async () => {
      await CompanyInfoApi.deleteCompanyInfoList(ids)
      checkedIds.value = []
      message.success('批量删除已提交')
      await getList()
    },
    true
  )
}

onMounted(() => {
  getList()
})
</script>

<template>
  <div class="app-container company-info-page" data-recipe="list-drawer">
    <!-- 查询区 -->
    <section class="ci-card ci-card--query" data-gate="companyInfoSearch">
      <TnSearch
        keyword-hint="支持企业名称、企业编码，多个关键字用逗号分隔"
        :conditions="activeConditions"
        @search="handleKeyword"
        @advanced="advancedVisible = true"
        @reset="resetQuery"
        @remove-condition="removeCondition"
      />
    </section>

    <!-- 列表：标题在左，主操作按钮同行在右 -->
    <section class="ci-card">
      <div class="ci-card-head">
        <div class="ci-card-title">
          全部企业档案
          <span class="ci-card-sub">共 <b>{{ total }}</b> 家</span>
          <span v-if="checkedIds.length" class="ci-card-selected">
            已选 <b>{{ checkedIds.length }}</b> 项
          </span>
        </div>
        <TnTableToolbar
          as-primary-bar
          :primary-action="primaryAction"
          :selected-count="checkedIds.length"
          :actions="toolbarActions"
          data-gate="companyInfoCreate"
          data-covers="companyInfoColumns"
          @action="onToolbarAction"
          @refresh="getList"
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
        @selection-change="onSelectionChange"
      >
        <template #empty>
          <div class="ci-empty">
            <p>暂无企业档案</p>
            <div class="ci-empty-actions">
              <TnButton variant="primary" @click="openCreate">新增企业</TnButton>
            </div>
          </div>
        </template>
        <template #name="{ row }">
          <TnButton variant="text" class="ci-name-link" data-gate="companyInfoDetail" @click="openDetail(row)">
            {{ row.name }}
          </TnButton>
        </template>
        <template #contactName="{ row }">
          <span data-token="contactName">{{ row.contactName || '-' }}</span>
        </template>
        <template #contactPhone="{ row }">
          <span data-token="contactPhone">{{ row.contactPhone || '-' }}</span>
        </template>
        <template #updateTime="{ row }">
          <span data-token="updateTime">{{ formatTime(row.updateTime) }}</span>
        </template>
        <template #updaterName="{ row }">
          <span data-token="updaterName">{{ row.updaterName || '-' }}</span>
        </template>
        <template #ops="{ row }">
          <div class="ops-cell">
            <TnButton variant="text" data-gate="companyInfoUpdate" @click="openEdit(row)">编辑</TnButton>
            <TnButton variant="text-danger" data-gate="companyInfoDelete" @click="askDelete(row)">删除</TnButton>
          </div>
        </template>
      </TnTable>

      <div class="ci-pager">
        <TnPagination
          :total="total"
          :page="pager.pageNo"
          :page-size="pager.pageSize"
          @update:page="onPageChange"
          @update:pageSize="onSizeChange"
        />
      </div>
    </section>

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

    <!-- 高级搜索：登记件 TnQueryDrawer，字段随可见业务列自适应（DEC-CI-006） -->
    <TnQueryDrawer
      :model-value="advancedVisible"
      title="高级搜索"
      :size="680"
      :column-count="1"
      :fields="advFields"
      :conditions="advConditions"
      tip="条件行随列设置可见列自适应，一字段一行；留空的条件不参与查询"
      data-gate="companyInfoAdvanced"
      @update:model-value="advancedVisible = $event"
      @search="onAdvancedSearch"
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
    <CompanyInfoForm ref="formRef" @success="getList" />
    <CompanyInfoDetail ref="detailRef" />
  </div>
</template>

<style scoped lang="scss">
.company-info-page {
  padding: var(--page-pad);
  background: var(--tn-050);
  font-family: var(--tn-font);
}

.ci-card {
  padding: 14px 16px;
  margin-bottom: 12px;
  border: 1px solid var(--tn-200);
  border-radius: var(--tn-radius-lg);
  background: var(--tn-0);
  box-shadow: var(--shadow);
}

.ci-card--query {
  padding: 12px 16px;
  box-shadow: none;
}

.ci-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
  flex-wrap: nowrap;
}

.ci-card-title {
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

.ci-card-sub {
  color: var(--tn-600);
  font-size: var(--fs-mini);
  font-weight: 400;

  b {
    color: var(--tn-primary);
    font-weight: 600;
  }
}

.ci-card-selected {
  padding-left: 8px;
  border-left: 1px solid var(--tn-200);
  color: var(--tn-primary);
  font-size: var(--fs-mini);
  font-weight: 400;

  b {
    font-weight: 600;
  }
}

.ci-empty {
  padding: 28px 0 22px;
  color: var(--tn-600);
  font-size: var(--fs-aux);

  p {
    margin: 0 0 12px;
  }
}

.ci-empty-actions {
  display: flex;
  justify-content: center;
  gap: 8px;
}

.ci-name-link {
  max-width: 168px;
  overflow: hidden;
  color: var(--tn-primary);
  text-overflow: ellipsis;
  white-space: nowrap;

  &:hover {
    text-decoration: underline;
  }
}

.ci-pager {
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

.ci-card :deep(.el-table .cell) {
  white-space: nowrap;
  text-overflow: ellipsis;
}

:deep(.el-table__cell.el-table-fixed-column--right) {
  border-left: 1px solid var(--tn-200);
  box-shadow: -6px 0 8px -8px var(--tn-400);
}
</style>
