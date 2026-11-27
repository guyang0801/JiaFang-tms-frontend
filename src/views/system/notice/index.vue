<script lang="ts" setup>
// 通知公告 · 就地 Tn 化（原生菜单 /system/notice；产品需求-消息中心 V1.2 DEC-MSG-005 纳入本期）
// 口径：CRUD + 批量删除 + 推送（推送=把公告内容发站内信给用户，推送弹窗二次确认）；查询条件沿原生（标题/状态）
import { computed, onMounted, reactive, ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnColumnSetting } from '@/components/TnColumnSetting'
import { TnDialog } from '@/components/TnDialog'
import { TnPagination } from '@/components/TnPagination'
import { TnQueryDrawer } from '@/components/TnQueryDrawer'
import type { TnQueryField } from '@/components/TnQueryDrawer'
import { OP_ENUM, OP_TEXT } from '@/components/TnQueryDrawer'
import { TnSearch } from '@/components/TnSearch'
import { TnStatusTag } from '@/components/TnStatusTag'
import { TnTable } from '@/components/TnTable'
import { TnTableToolbar } from '@/components/TnTableToolbar'
import type { TnToolbarAction } from '@/components/TnTableToolbar'
import * as NoticeApi from '@/api/system/notice'
import { useConfirm } from '@/hooks/web/useConfirm'
import { formatDate } from '@/utils/formatTime'
import { defaultColumns } from './notice-columns'
import { commonStatusOptions } from '@/constants/commonStatus'
import NoticeForm from './NoticeForm.vue'
import NoticePushForm from './NoticePushForm.vue'

defineOptions({ name: 'SystemNotice' })

const message = useMessage()

const noticeTypeOptions = [
  { label: '通知', value: 1 },
  { label: '公告', value: 2 }
]
const noticeTypeLabelOf = (value: any) =>
  noticeTypeOptions.find((o) => o.value === Number(value))?.label || '-'
const formatTime = (value?: string | number | null) => (value ? formatDate(value, 'YYYY-MM-DD HH:mm') : '-')

/* ---------- 列设置 ---------- */
const lockedColumns = defaultColumns.filter((col: any) => !col.prop)
const configurable = defaultColumns
  .filter((col: any) => !!col.prop)
  .map((col: any) => ({ prop: col.prop, label: col.label, token: col.token }))
const defaults = defaultColumns.filter((col: any) => !!col.prop && col.visible !== false).map((col: any) => col.prop)

const colState = reactive({
  visible: false,
  visibleProps: [...defaults] as string[],
  order: configurable.map((col: any) => col.prop) as string[],
  fixed: {} as Record<string, 'left' | 'right' | ''>
})

const visibleColumns = computed(() => {
  const left: any[] = []
  const mid: any[] = []
  const right: any[] = []
  for (const prop of colState.order) {
    if (!colState.visibleProps.includes(prop)) continue
    const col = defaultColumns.find((c: any) => c.prop === prop)
    if (!col) continue
    const side = colState.fixed[prop]
    const item = side ? { ...col, fixed: side } : { ...col, fixed: false }
    if (side === 'left') left.push(item)
    else if (side === 'right') right.push(item)
    else mid.push(item)
  }
  return [...lockedColumns, ...left, ...mid, ...right]
})

const onColumnChange = (payload: { visible: string[]; order: string[]; fixed: Record<string, 'left' | 'right' | ''> }) => {
  colState.visibleProps = payload.visible
  colState.order = payload.order
  colState.fixed = payload.fixed || {}
}

/* ---------- 查询（沿原生：公告标题 / 公告状态） ---------- */
const advFields = computed<TnQueryField[]>(() => [
  { key: 'title', label: '公告标题', token: 'title', type: 'input', operators: OP_TEXT, placeholder: '请输入公告标题' },
  { key: 'status', label: '状态', token: 'status', type: 'select', options: commonStatusOptions, operators: OP_ENUM }
])

const query = reactive({
  keyword: '',
  conditions: {} as Record<string, { op: string; value?: any; value2?: any }>,
  advancedVisible: false,
  pageNo: 1
})
const state = reactive({
  loading: false,
  list: [] as any[],
  total: 0,
  checkedIds: [] as number[],
  pageSize: 10
})

const conditionsOf = (src: Record<string, any>) =>
  Object.entries(src).map(([field, cond]) => ({ field, op: cond.op, value: cond.value, value2: cond.value2 }))

const advLabelOf = (key: string) => advFields.value.find((f) => f.key === key)?.label || key
const advValueLabelOf = (key: string, value: any) => {
  const options = key === 'status' ? commonStatusOptions : undefined
  if (options) return options.find((o) => o.value === Number(value))?.label ?? String(value)
  return String(value)
}
const activeConditions = computed(() =>
  Object.entries(query.conditions).map(([key, cond]) => {
    const opLabel = advFields.value.find((f) => f.key === key)?.operators?.find((o) => o.value === cond.op)?.label || cond.op
    const valueLabel = cond.value2
      ? `${advValueLabelOf(key, cond.value)} 至 ${advValueLabelOf(key, cond.value2)}`
      : advValueLabelOf(key, cond.value)
    return { key, label: `${advLabelOf(key)}：${opLabel} ${valueLabel}` }
  })
)

const resetQuery = () => {
  query.keyword = ''
  Object.keys(query.conditions).forEach((k) => delete query.conditions[k])
  query.pageNo = 1
  getList()
}

const onAdvancedSearch = (values: Record<string, any>) => {
  Object.keys(query.conditions).forEach((k) => delete query.conditions[k])
  Object.assign(query.conditions, values)
  query.advancedVisible = false
  query.pageNo = 1
  getList()
}

const removeCondition = (index: number) => {
  const key = activeConditions.value[index]?.key
  if (!key) return
  delete query.conditions[key]
  query.pageNo = 1
  getList()
}

const getList = async () => {
  state.loading = true
  try {
    const data: any = await NoticeApi.getNoticePage({
      pageNo: query.pageNo,
      pageSize: state.pageSize,
      keyword: query.keyword || undefined,
      conditions: conditionsOf(query.conditions)
    })
    state.list = data.list || []
    state.total = data.total || 0
  } finally {
    state.loading = false
  }
}

const handleKeyword = (value: string) => {
  query.keyword = value
  query.pageNo = 1
  getList()
}
const onPageChange = (page: number) => {
  query.pageNo = page
  getList()
}
const onSizeChange = (size: number) => {
  state.pageSize = size
  query.pageNo = 1
  getList()
}
const onSelectionChange = (rows: any[]) => {
  state.checkedIds = rows.map((row) => row.id)
}

/* ---------- 工具条（新增公告主操作 + 批量删除） ---------- */
const primaryAction = { key: 'create', label: '新增公告', icon: 'ep:plus' }
const toolbarActions: TnToolbarAction[] = [{ key: 'delete', label: '批量删除', icon: 'ep:delete', variant: 'danger', always: false }]

const { confirmState, confirmLoading, askConfirm, closeConfirm, runConfirm } = useConfirm()

const onToolbarAction = (key: string) => {
  if (key === 'create') openCreate()
  else if (key === 'delete') askDeleteBatch()
}

/* ---------- 公告 CRUD / 删除 / 推送 ---------- */
const formRef = ref()
const pushRef = ref()

const openCreate = () => formRef.value?.open('create')
const openEdit = (row: any) => formRef.value?.open('update', row.id)
const openPush = (row: any) => pushRef.value?.open(row)

const askDeleteNotice = (row: any) => {
  askConfirm(
    '删除公告',
    `删除「${row.title}」后不可恢复，收件侧不再展示该公告，请确认。`,
    async () => {
      await NoticeApi.deleteNotice(row.id)
      message.success('公告已删除')
      await getList()
    }
  )
}

const askDeleteBatch = () => {
  if (!state.checkedIds.length) {
    message.warning('请先勾选要删除的公告')
    return
  }
  const ids = [...state.checkedIds]
  askConfirm('批量删除公告', `将删除选中的 ${ids.length} 条公告，删除后不可恢复，请确认。`, async () => {
    await NoticeApi.deleteNoticeList(ids)
    state.checkedIds = []
    message.success('批量删除已提交')
    await getList()
  })
}

onMounted(() => {
  getList()
})
</script>

<template>
  <div class="app-container nc-page" data-recipe="list-drawer">
    <section class="nc-card nc-card--query" data-gate="noticeSearch">
      <TnSearch
        keyword-hint="支持公告标题、公告内容关键字，多个关键字用逗号分隔"
        :conditions="activeConditions"
        @search="handleKeyword"
        @advanced="query.advancedVisible = true"
        @reset="resetQuery"
        @remove-condition="removeCondition"
      />
    </section>

    <section class="nc-card">
      <div class="nc-card-head">
        <div class="nc-card-title">
          全部公告
          <span class="nc-card-sub">共 <b>{{ state.total }}</b> 条公告</span>
          <span v-if="state.checkedIds.length" class="nc-card-selected">
            已选 <b>{{ state.checkedIds.length }}</b> 项
          </span>
        </div>
        <TnTableToolbar
          as-primary-bar
          :primary-action="primaryAction"
          :actions="toolbarActions"
          :selected-count="state.checkedIds.length"
          data-gate="noticeCreate"
          data-covers="noticeColumns,noticeDelete"
          @action="onToolbarAction"
          @refresh="getList"
          @columns="colState.visible = true"
        />
      </div>

      <TnTable
        :columns="visibleColumns"
        :data="state.list"
        :loading="state.loading"
        row-key="id"
        sticky-header
        :ops-width="168"
        ops-fixed="right"
        @selection-change="onSelectionChange"
      >
        <template #title="{ row }">
          <span data-token="title">{{ row.title }}</span>
        </template>
        <template #type="{ row }">
          <span data-token="type">{{ noticeTypeLabelOf(row.type) }}</span>
        </template>
        <template #status="{ row }">
          <span data-token="status">
            <TnStatusTag :tone="row.status === 0 ? 'success' : 'info'" :text="row.status === 0 ? '启用' : '停用'" />
          </span>
        </template>
        <template #creatorName="{ row }">
          <span data-token="creatorName">{{ row.creatorName || '-' }}</span>
        </template>
        <template #createTime="{ row }">
          <span data-token="createTime">{{ formatTime(row.createTime) }}</span>
        </template>
        <template #ops="{ row }">
          <div class="ops-cell">
            <TnButton variant="text" data-gate="noticeUpdate" @click="openEdit(row)">编辑</TnButton>
            <TnButton variant="text" data-gate="noticePush" @click="openPush(row)">推送</TnButton>
            <TnButton variant="text-danger" data-gate="noticeDelete" @click="askDeleteNotice(row)">删除</TnButton>
          </div>
        </template>
      </TnTable>

      <div class="nc-pager">
        <TnPagination
          :total="state.total"
          :page="query.pageNo"
          :page-size="state.pageSize"
          @update:page="onPageChange"
          @update:pageSize="onSizeChange"
        />
      </div>
    </section>

    <TnQueryDrawer
      :model-value="query.advancedVisible"
      title="高级搜索"
      :size="680"
      :column-count="1"
      :fields="advFields"
      :conditions="{ ...query.conditions }"
      tip="条件行随列设置可见列自适应，一字段一行；留空的条件不参与查询"
      data-gate="noticeAdvanced"
      data-covers="title,status"
      @update:model-value="query.advancedVisible = $event"
      @search="onAdvancedSearch"
      @reset="resetQuery"
    />

    <TnColumnSetting
      :model-value="colState.visible"
      :columns="configurable"
      :visible="colState.visibleProps"
      :default-visible="defaults"
      :fixed="colState.fixed"
      @update:model-value="colState.visible = $event"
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

    <NoticeForm ref="formRef" @success="getList" />
    <NoticePushForm ref="pushRef" @success="getList" />
  </div>
</template>

<style scoped lang="scss">
.nc-page {
  padding: var(--page-pad);
  background: var(--tn-050);
  font-family: var(--tn-font);
}

.nc-card {
  padding: 14px 16px;
  margin-bottom: 12px;
  border: 1px solid var(--tn-200);
  border-radius: var(--tn-radius-lg);
  background: var(--tn-0);
  box-shadow: var(--shadow);
}

.nc-card--query {
  padding: 12px 16px;
  box-shadow: none;
}

.nc-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
  flex-wrap: nowrap;
}

.nc-card-title {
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

.nc-card-sub {
  color: var(--tn-600);
  font-size: var(--fs-mini);
  font-weight: 400;

  b {
    color: var(--tn-primary);
    font-weight: 600;
  }
}

.nc-card-selected {
  padding-left: 8px;
  border-left: 1px solid var(--tn-200);
  color: var(--tn-primary);
  font-size: var(--fs-mini);
  font-weight: 400;

  b {
    font-weight: 600;
  }
}

.nc-pager {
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

.nc-card :deep(.el-table .cell) {
  white-space: nowrap;
  text-overflow: ellipsis;
}

:deep(.el-table__cell.el-table-fixed-column--right) {
  border-left: 1px solid var(--tn-200);
  box-shadow: -6px 0 8px -8px var(--tn-400);
}
</style>
