<script lang="ts" setup>
// 我的站内信 · 就地 Tn 化（配方页；静态路由 MyNotifyMessage，顶栏铃铛入口）
// 口径：DESIGN.md §二/§三/§四/§六 + 产品需求-消息中心 V1.1 §13.1（DEC-MSG-004 B 路线）
import { computed, onMounted, reactive, ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnColumnSetting } from '@/components/TnColumnSetting'
import { TnDialog } from '@/components/TnDialog'
import { TnPagination } from '@/components/TnPagination'
import { TnQueryDrawer } from '@/components/TnQueryDrawer'
import type { TnQueryField } from '@/components/TnQueryDrawer'
import { OP_DATE, OP_ENUM } from '@/components/TnQueryDrawer'
import { TnSearch } from '@/components/TnSearch'
import { TnStatusTag } from '@/components/TnStatusTag'
import { TnTable } from '@/components/TnTable'
import { TnTableToolbar } from '@/components/TnTableToolbar'
import type { TnToolbarAction } from '@/components/TnTableToolbar'
import * as MessageApi from '@/api/system/notify/message'
import { useConfirm } from '@/hooks/web/useConfirm'
import { formatDate } from '@/utils/formatTime'
import { defaultColumns } from './my-notify-columns'
import MessageDetail from './MessageDetail.vue'

defineOptions({ name: 'MyNotifyMessage' })

const message = useMessage()

const readStatusOptions = [
  { label: '已读', value: 1 },
  { label: '未读', value: 0 }
]
const templateTypeOptions = [
  { label: '通知公告', value: 1 },
  { label: '系统消息', value: 2 }
]
const templateTypeLabelOf = (value: any) =>
  templateTypeOptions.find((o) => o.value === Number(value))?.label || '-'
const formatTime = (value?: string | number | null) => (value ? formatDate(value, 'YYYY-MM-DD HH:mm') : '-')

/* ---------- 列设置（登记件 TnColumnSetting） ---------- */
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

/* ---------- 查询（关键字 + 高级搜索，PRD §13.1 恰好 2 条件） ---------- */
const advFields = computed<TnQueryField[]>(() => [
  { key: 'readStatus', label: '是否已读', token: 'readStatus', type: 'select', options: readStatusOptions, operators: OP_ENUM },
  { key: 'createTime', label: '发送时间', token: 'createTime', type: 'date', operators: OP_DATE, placeholder: '请选择日期' }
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
  const options = key === 'readStatus' ? readStatusOptions : undefined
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
    const data: any = await MessageApi.getMyNotifyMessagePage({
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

/* ---------- 工具条（PRD：标记已读 / 全部已读 / 删除） ---------- */
const toolbarActions: TnToolbarAction[] = [
  { key: 'read', label: '标记已读', icon: 'ep:reading', always: true },
  { key: 'readAll', label: '全部已读', icon: 'ep:reading', always: true },
  { key: 'delete', label: '删除', icon: 'ep:delete', variant: 'danger', always: false }
]

const { confirmState, confirmLoading, askConfirm, closeConfirm, runConfirm } = useConfirm()

const onToolbarAction = (key: string) => {
  if (key === 'read') askMarkRead()
  else if (key === 'readAll') askReadAll()
  else if (key === 'delete') askDeleteBatch()
}

const askMarkRead = () => {
  if (!state.checkedIds.length) {
    message.warning('请先勾选未读消息')
    return
  }
  const ids = [...state.checkedIds]
  askConfirm('标记已读', `将选中的 ${ids.length} 条消息标记为已读。`, async () => {
    await MessageApi.updateNotifyMessageRead(ids)
    state.checkedIds = []
    message.success('已标记已读')
    await getList()
  })
}

const askReadAll = () => {
  askConfirm('全部已读', '将全部未读消息标记为已读，操作不可撤销。', async () => {
    await MessageApi.updateAllNotifyMessageRead()
    message.success('全部消息已读')
    await getList()
  })
}

const askDeleteMessage = (row: any) => {
  askConfirm('删除消息', `删除「${row.templateNickname}」的这条消息后不可恢复。`, async () => {
    await MessageApi.myNotifyMessageDelete(row.id)
    message.success('消息已删除')
    await getList()
  })
}

const askDeleteBatch = () => {
  if (!state.checkedIds.length) {
    message.warning('请先勾选要删除的已读消息')
    return
  }
  const ids = [...state.checkedIds]
  askConfirm('批量删除消息', `将删除选中的 ${ids.length} 条消息：未读消息会被跳过。`, async () => {
    for (const id of ids) {
      const row = state.list.find((item) => item.id === id)
      if (row?.readStatus) await MessageApi.myNotifyMessageDelete(id)
    }
    state.checkedIds = []
    message.success('批量删除已提交')
    await getList()
  })
}

/* ---------- 详情（未读打开自动已读） ---------- */
const detailRef = ref()
const openDetail = (row: any) => detailRef.value?.open(row)

onMounted(() => {
  getList()
})
</script>

<template>
  <div class="app-container mn-page" data-recipe="list-drawer">
    <section class="mn-card mn-card--query" data-gate="mySearch">
      <TnSearch
        keyword-hint="支持消息内容、发送人名称，多个关键字用逗号分隔"
        :conditions="activeConditions"
        @search="handleKeyword"
        @advanced="query.advancedVisible = true"
        @reset="resetQuery"
        @remove-condition="removeCondition"
      />
    </section>

    <section class="mn-card">
      <div class="mn-card-head">
        <div class="mn-card-title">
          我的收件箱
          <span class="mn-card-sub">共 <b>{{ state.total }}</b> 条消息</span>
          <span v-if="state.checkedIds.length" class="mn-card-selected">
            已选 <b>{{ state.checkedIds.length }}</b> 项
          </span>
        </div>
        <TnTableToolbar
          :selected-count="state.checkedIds.length"
          :actions="toolbarActions"
          data-gate="myRead"
          data-covers="myReadAll,myDelete,myColumns"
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
        :ops-width="128"
        ops-fixed="right"
        @selection-change="onSelectionChange"
      >
        <template #templateNickname="{ row }">
          <span data-token="templateNickname">{{ row.templateNickname || '-' }}</span>
        </template>
        <template #templateContent="{ row }">
          <TnButton variant="text" class="mn-content-link" data-gate="myDetail" :title="row.templateContent" @click="openDetail(row)">
            <span data-token="templateContent">{{ row.templateContent }}</span>
          </TnButton>
        </template>
        <template #templateType="{ row }">
          <span data-token="templateType">{{ templateTypeLabelOf(row.templateType) }}</span>
        </template>
        <template #readStatus="{ row }">
          <span data-token="readStatus">
            <TnStatusTag :tone="row.readStatus ? 'success' : 'info'" :text="row.readStatus ? '已读' : '未读'" />
          </span>
        </template>
        <template #readTime="{ row }">
          <span data-token="readTime">{{ formatTime(row.readTime) }}</span>
        </template>
        <template #createTime="{ row }">
          <span data-token="createTime">{{ formatTime(row.createTime) }}</span>
        </template>
        <template #ops="{ row }">
          <div class="ops-cell">
            <TnButton v-if="row.readStatus" variant="text-danger" data-gate="myDelete" @click="askDeleteMessage(row)">删除</TnButton>
          </div>
        </template>
      </TnTable>

      <div class="mn-pager">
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
      data-gate="myAdvanced"
      data-covers="readStatus,createTime"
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

    <MessageDetail ref="detailRef" />
  </div>
</template>

<style scoped lang="scss">
.mn-page {
  padding: var(--page-pad);
  background: var(--tn-050);
  font-family: var(--tn-font);
}

.mn-card {
  padding: 14px 16px;
  margin-bottom: 12px;
  border: 1px solid var(--tn-200);
  border-radius: var(--tn-radius-lg);
  background: var(--tn-0);
  box-shadow: var(--shadow);
}

.mn-card--query {
  padding: 12px 16px;
  box-shadow: none;
}

.mn-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
  flex-wrap: nowrap;
}

.mn-card-title {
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

.mn-card-sub {
  color: var(--tn-600);
  font-size: var(--fs-mini);
  font-weight: 400;

  b {
    color: var(--tn-primary);
    font-weight: 600;
  }
}

.mn-card-selected {
  padding-left: 8px;
  border-left: 1px solid var(--tn-200);
  color: var(--tn-primary);
  font-size: var(--fs-mini);
  font-weight: 400;

  b {
    font-weight: 600;
  }
}

.mn-content-link {
  max-width: 320px;
  overflow: hidden;
  white-space: nowrap;

  span {
    overflow: hidden;
    text-overflow: ellipsis;
  }
}

.mn-pager {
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

.mn-card :deep(.el-table .cell) {
  white-space: nowrap;
  text-overflow: ellipsis;
}

:deep(.el-table__cell.el-table-fixed-column--right) {
  border-left: 1px solid var(--tn-200);
  box-shadow: -6px 0 8px -8px var(--tn-400);
}
</style>
