<script lang="ts" setup>
// 消息记录 · 就地 Tn 化（配方页；原生菜单 339，管理侧发送记录）
// 口径：DESIGN.md §二/§三/§四/§六 + 产品需求-消息中心 V1.1 §13.1（DEC-MSG-004 / DEC-MSG-003 重发）
import { computed, onMounted, reactive, ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnColumnSetting } from '@/components/TnColumnSetting'
import { TnDialog } from '@/components/TnDialog'
import { TnImportDrawer } from '@/components/TnImportDrawer'
import { TnPagination } from '@/components/TnPagination'
import { TnQueryDrawer } from '@/components/TnQueryDrawer'
import type { TnQueryField } from '@/components/TnQueryDrawer'
import { OP_DATE, OP_ENUM, OP_TEXT } from '@/components/TnQueryDrawer'
import { TnSearch } from '@/components/TnSearch'
import { TnStatusTag } from '@/components/TnStatusTag'
import { TnTable } from '@/components/TnTable'
import { TnTableToolbar } from '@/components/TnTableToolbar'
import type { TnToolbarAction } from '@/components/TnTableToolbar'
import * as MessageApi from '@/api/system/notify/message'
import { useConfirm } from '@/hooks/web/useConfirm'
import { useExportTask } from '@/hooks/web/useExportTask'
import { formatDate } from '@/utils/formatTime'
import { defaultColumns } from './notify-message-columns'
import MessageDetail from './MessageDetail.vue'

defineOptions({ name: 'SystemNotifyMessage' })

const message = useMessage()

const userTypeOptions = [
  { label: '管理员', value: 2 },
  { label: '会员', value: 1 }
]
const templateTypeOptions = [
  { label: '通知公告', value: 1 },
  { label: '系统消息', value: 2 }
]
const userTypeLabelOf = (value: any) => userTypeOptions.find((o) => o.value === Number(value))?.label || '-'
const templateTypeLabelOf = (value: any) =>
  templateTypeOptions.find((o) => o.value === Number(value))?.label || '-'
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

/* ---------- 查询（PRD §13.1 记录列恰好 5 条件） ---------- */
const advFields = computed<TnQueryField[]>(() => [
  { key: 'userId', label: '用户编号', token: 'userId', type: 'input', operators: OP_ENUM, placeholder: '请输入用户编号' },
  { key: 'userType', label: '用户类型', token: 'userType', type: 'select', options: userTypeOptions, operators: OP_ENUM },
  { key: 'templateCode', label: '模板编码', token: 'templateCode', type: 'input', operators: OP_TEXT, placeholder: '请输入模板编码' },
  { key: 'templateType', label: '模板类型', token: 'templateType', type: 'select', options: templateTypeOptions, operators: OP_ENUM },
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
  const options = key === 'userType' ? userTypeOptions : key === 'templateType' ? templateTypeOptions : undefined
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
    const data: any = await MessageApi.getNotifyMessagePage({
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

/* ---------- 工具条（导出 + 批量删除） ---------- */
const toolbarActions: TnToolbarAction[] = [
  { key: 'delete', label: '批量删除', icon: 'ep:delete', variant: 'danger', always: false }
]

const { confirmState, confirmLoading, askConfirm, closeConfirm, runConfirm } = useConfirm()

const onToolbarAction = (key: string) => {
  if (key === 'delete') askDeleteBatch()
}

const askDeleteMessage = (row: any) => {
  askConfirm('删除消息记录', `删除用户 ${row.userId} 的这条发送记录后，收件人将不再可见，操作不可恢复。`, async () => {
    await MessageApi.deleteNotifyMessage(row.id)
    message.success('记录已删除')
    await getList()
  })
}

const askDeleteBatch = () => {
  if (!state.checkedIds.length) {
    message.warning('请先勾选要删除的记录')
    return
  }
  const ids = [...state.checkedIds]
  askConfirm('批量删除消息记录', `将删除选中的 ${ids.length} 条发送记录：管理侧删除影响收件人可见性，请确认。`, async () => {
    for (const id of ids) await MessageApi.deleteNotifyMessage(id)
    state.checkedIds = []
    message.success('批量删除已提交')
    await getList()
  })
}

/* ---------- 重发（DEC-MSG-003：按原收件人+原模板快照重发，原记录不动） ---------- */
const askResend = (row: any) => {
  askConfirm(
    '重发消息',
    `按原收件人（用户 ${row.userId}）与原模板快照（${row.templateCode}）重新发送一条新消息；原记录保持不变。`,
    async () => {
      await MessageApi.resendNotifyMessage(row.id)
      message.success('重发成功，新消息已送达原收件人')
      await getList()
    }
  )
}

/* ---------- 导出：任务中心异步（禁前端同步导出、禁 .csv） ---------- */
const exportTask = useExportTask<MessageApi.MessagePageReqVO>({
  submit: MessageApi.createMessageExportTask,
  query: MessageApi.getMessageExportTask,
  download: MessageApi.downloadMessageExportTask
})
const taskRef = ref()

const handleExport = () => {
  askConfirm(
    '导出当前筛选结果',
    '导出走任务中心异步生成 .xlsx，完成后可在任务中心下载。',
    async () => {
      const params: MessageApi.MessagePageReqVO = {
        pageNo: 1,
        pageSize: 10000,
        keyword: query.keyword || undefined,
        conditions: conditionsOf(query.conditions)
      }
      const task = await exportTask.submitExport(params, '消息记录.xlsx')
      taskRef.value?.addTask(task)
      taskRef.value?.open('task')
      message.success('导出任务已提交')
    },
    false
  )
}

/* ---------- 详情 ---------- */
const detailRef = ref()
const openDetail = (row: any) => detailRef.value?.open(row)

onMounted(() => {
  getList()
})
</script>

<template>
  <div class="app-container nm-page" data-recipe="list-drawer">
    <section class="nm-card nm-card--query" data-gate="recSearch">
      <TnSearch
        keyword-hint="支持模板编码、消息内容、用户编号，多个关键字用逗号分隔"
        :conditions="activeConditions"
        @search="handleKeyword"
        @advanced="query.advancedVisible = true"
        @reset="resetQuery"
        @remove-condition="removeCondition"
      />
    </section>

    <section class="nm-card">
      <div class="nm-card-head">
        <div class="nm-card-title">
          全部发送记录
          <span class="nm-card-sub">共 <b>{{ state.total }}</b> 条记录</span>
          <span v-if="state.checkedIds.length" class="nm-card-selected">
            已选 <b>{{ state.checkedIds.length }}</b> 项
          </span>
        </div>
        <TnTableToolbar
          :selected-count="state.checkedIds.length"
          :actions="toolbarActions"
          show-export
          data-gate="recExport"
          data-covers="recDelete,recColumns"
          @action="onToolbarAction"
          @refresh="getList"
          @export="handleExport"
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
        <template #userType="{ row }">
          <span data-token="userType">{{ userTypeLabelOf(row.userType) }}</span>
        </template>
        <template #userId="{ row }">
          <span data-token="userId">{{ row.userId }}</span>
        </template>
        <template #templateCode="{ row }">
          <span data-token="templateCode">{{ row.templateCode }}</span>
        </template>
        <template #templateNickname="{ row }">
          <span data-token="templateNickname">{{ row.templateNickname || '-' }}</span>
        </template>
        <template #templateContent="{ row }">
          <TnButton variant="text" class="nm-content-link" data-gate="recDetail" @click="openDetail(row)">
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
            <TnButton variant="text" data-gate="recDetail" @click="openDetail(row)">详情</TnButton>
            <TnButton variant="text" data-gate="recResend" @click="askResend(row)">重发</TnButton>
            <TnButton variant="text-danger" data-gate="recDelete" @click="askDeleteMessage(row)">删除</TnButton>
          </div>
        </template>
      </TnTable>

      <div class="nm-pager">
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
      data-gate="recAdvanced"
      data-covers="userId,userType,templateCode,templateType,createTime"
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
    <TnImportDrawer ref="taskRef" title="任务中心" :download-task="exportTask.downloadTask" />
  </div>
</template>

<style scoped lang="scss">
.nm-page {
  padding: var(--page-pad);
  background: var(--tn-050);
  font-family: var(--tn-font);
}

.nm-card {
  padding: 14px 16px;
  margin-bottom: 12px;
  border: 1px solid var(--tn-200);
  border-radius: var(--tn-radius-lg);
  background: var(--tn-0);
  box-shadow: var(--shadow);
}

.nm-card--query {
  padding: 12px 16px;
  box-shadow: none;
}

.nm-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
  flex-wrap: nowrap;
}

.nm-card-title {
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

.nm-card-sub {
  color: var(--tn-600);
  font-size: var(--fs-mini);
  font-weight: 400;

  b {
    color: var(--tn-primary);
    font-weight: 600;
  }
}

.nm-card-selected {
  padding-left: 8px;
  border-left: 1px solid var(--tn-200);
  color: var(--tn-primary);
  font-size: var(--fs-mini);
  font-weight: 400;

  b {
    font-weight: 600;
  }
}

.nm-content-link {
  max-width: 320px;
  overflow: hidden;
  white-space: nowrap;

  span {
    overflow: hidden;
    text-overflow: ellipsis;
  }
}

.nm-pager {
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

.nm-card :deep(.el-table .cell) {
  white-space: nowrap;
  text-overflow: ellipsis;
}

:deep(.el-table__cell.el-table-fixed-column--right) {
  border-left: 1px solid var(--tn-200);
  box-shadow: -6px 0 8px -8px var(--tn-400);
}
</style>
