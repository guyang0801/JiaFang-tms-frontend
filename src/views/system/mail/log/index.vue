<script lang="ts" setup>
// 邮件记录 · 就地 Tn 化（只读日志页；原生菜单 /system/mail-log）
// 口径：产品需求-消息中心 V1.2（DEC-MSG-005）——只读日志：无新增/编辑/删除/导出，
//       仅关键字 + 高级搜索、刷新、列设置、详情抽屉
import { computed, onMounted, reactive, ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnColumnSetting } from '@/components/TnColumnSetting'
import { TnPagination } from '@/components/TnPagination'
import { TnQueryDrawer } from '@/components/TnQueryDrawer'
import type { TnQueryField } from '@/components/TnQueryDrawer'
import { OP_DATE, OP_ENUM, OP_TEXT } from '@/components/TnQueryDrawer'
import { TnSearch } from '@/components/TnSearch'
import { TnStatusTag } from '@/components/TnStatusTag'
import { TnTable } from '@/components/TnTable'
import { TnTableToolbar } from '@/components/TnTableToolbar'
import * as MailLogApi from '@/api/system/mail/log'
import { formatDate } from '@/utils/formatTime'
import { defaultColumns } from './mail-log-columns'
import MailLogDetail from './MailLogDetail.vue'

defineOptions({ name: 'SystemMailLog' })

const userTypeOptions = [
  { label: '管理员', value: 2 },
  { label: '会员', value: 1 }
]
const sendStatusOptions = [
  { label: '初始化', value: 0 },
  { label: '发送成功', value: 10 },
  { label: '发送失败', value: 20 },
  { label: '不发送', value: 30 }
]
const userTypeLabelOf = (value: any) => userTypeOptions.find((o) => o.value === Number(value))?.label || '-'
const sendStatusLabelOf = (value: any) => sendStatusOptions.find((o) => o.value === Number(value))?.label || '-'
const sendToneOf = (value: any) => (Number(value) === 10 ? 'success' : Number(value) === 20 ? 'danger' : 'info')
const formatTime = (value?: string | number | null) => (value ? formatDate(value, 'YYYY-MM-DD HH:mm') : '-')
const toMailsTextOf = (row: any) => (Array.isArray(row.toMails) && row.toMails.length ? row.toMails.join('、') : '-')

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

/* ---------- 查询（DEC-MSG-005 只读日志：邮箱账号下拉依赖账号接口，原型态不做该条件） ---------- */
const advFields = computed<TnQueryField[]>(() => [
  { key: 'toMails', label: '接收邮箱', token: 'toMails', type: 'input', operators: OP_TEXT, placeholder: '请输入接收邮箱' },
  { key: 'userId', label: '用户编号', token: 'userId', type: 'input', operators: OP_ENUM, placeholder: '请输入用户编号' },
  { key: 'userType', label: '用户类型', token: 'userType', type: 'select', options: userTypeOptions, operators: OP_ENUM },
  { key: 'templateId', label: '模板编号', token: 'templateId', type: 'input', operators: OP_ENUM, placeholder: '请输入模板编号' },
  { key: 'sendStatus', label: '发送状态', token: 'sendStatus', type: 'select', options: sendStatusOptions, operators: OP_ENUM },
  { key: 'sendTime', label: '发送时间', token: 'sendTime', type: 'date', operators: OP_DATE, placeholder: '请选择日期' }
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
  pageSize: 10
})

const conditionsOf = (src: Record<string, any>) =>
  Object.entries(src).map(([field, cond]) => ({ field, op: cond.op, value: cond.value, value2: cond.value2 }))

const advLabelOf = (key: string) => advFields.value.find((f) => f.key === key)?.label || key
const advValueLabelOf = (key: string, value: any) => {
  const options =
    key === 'userType' ? userTypeOptions : key === 'sendStatus' ? sendStatusOptions : undefined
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
    const data: any = await MailLogApi.getMailLogPage({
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

/* ---------- 详情（只读：详情抽屉） ---------- */
const detailRef = ref()
const openDetail = (row: any) => detailRef.value?.open(row)

onMounted(() => {
  getList()
})
</script>

<template>
  <div class="app-container ml-page" data-recipe="list-drawer">
    <section class="ml-card ml-card--query" data-gate="mailLogSearch">
      <TnSearch
        keyword-hint="支持接收邮箱、邮件标题、模板编码，多个关键字用逗号分隔"
        :conditions="activeConditions"
        @search="handleKeyword"
        @advanced="query.advancedVisible = true"
        @reset="resetQuery"
        @remove-condition="removeCondition"
      />
    </section>

    <section class="ml-card">
      <div class="ml-card-head">
        <div class="ml-card-title">
          全部邮件记录
          <span class="ml-card-sub">共 <b>{{ state.total }}</b> 条记录</span>
        </div>
        <TnTableToolbar
          data-covers="mailLogColumns"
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
        :ops-width="72"
        ops-fixed="right"
      >
        <template #toMails="{ row }">
          <span data-token="toMails">{{ toMailsTextOf(row) }}</span>
        </template>
        <template #userType="{ row }">
          <span data-token="userType">{{ userTypeLabelOf(row.userType) }}</span>
        </template>
        <template #userId="{ row }">
          <span data-token="userId">{{ row.userId ?? '-' }}</span>
        </template>
        <template #templateTitle="{ row }">
          <TnButton variant="text" class="ml-title-link" data-gate="mailLogDetail" @click="openDetail(row)">
            <span data-token="templateTitle">{{ row.templateTitle || '-' }}</span>
          </TnButton>
        </template>
        <template #templateId="{ row }">
          <span data-token="templateId">{{ row.templateId ?? '-' }}</span>
        </template>
        <template #sendStatus="{ row }">
          <span data-token="sendStatus">
            <TnStatusTag :tone="sendToneOf(row.sendStatus)" :text="sendStatusLabelOf(row.sendStatus)" />
          </span>
        </template>
        <template #sendTime="{ row }">
          <span data-token="sendTime">{{ formatTime(row.sendTime) }}</span>
        </template>
        <template #createTime="{ row }">
          <span data-token="createTime">{{ formatTime(row.createTime) }}</span>
        </template>
        <template #ops="{ row }">
          <div class="ops-cell">
            <TnButton variant="text" data-gate="mailLogDetail" @click="openDetail(row)">详情</TnButton>
          </div>
        </template>
      </TnTable>

      <div class="ml-pager">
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
      data-gate="mailLogAdvanced"
      data-covers="toMails,userId,userType,templateId,sendStatus,sendTime"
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

    <MailLogDetail ref="detailRef" />
  </div>
</template>

<style scoped lang="scss">
.ml-page {
  padding: var(--page-pad);
  background: var(--tn-050);
  font-family: var(--tn-font);
}

.ml-card {
  padding: 14px 16px;
  margin-bottom: 12px;
  border: 1px solid var(--tn-200);
  border-radius: var(--tn-radius-lg);
  background: var(--tn-0);
  box-shadow: var(--shadow);
}

.ml-card--query {
  padding: 12px 16px;
  box-shadow: none;
}

.ml-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
  flex-wrap: nowrap;
}

.ml-card-title {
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

.ml-card-sub {
  color: var(--tn-600);
  font-size: var(--fs-mini);
  font-weight: 400;

  b {
    color: var(--tn-primary);
    font-weight: 600;
  }
}

.ml-title-link {
  max-width: 320px;
  overflow: hidden;
  white-space: nowrap;

  span {
    overflow: hidden;
    text-overflow: ellipsis;
  }
}

.ml-pager {
  display: flex;
  justify-content: flex-end;
  margin-top: 14px;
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

.ml-card :deep(.el-table .cell) {
  white-space: nowrap;
  text-overflow: ellipsis;
}

:deep(.el-table__cell.el-table-fixed-column--right) {
  border-left: 1px solid var(--tn-200);
  box-shadow: -6px 0 8px -8px var(--tn-400);
}
</style>
