<script lang="ts" setup>
// 短信模板 · 就地 Tn 化（原生菜单 /system/sms-template；产品需求-消息中心 V1.2 DEC-MSG-005）
// 模板编码为业务模块发送调用键（SmsSendApi），全局唯一、编辑只读；占位符参数保存时自动解析；
// 短信渠道下拉走 simple-list 原型数据源（mock 自给，不依赖短信渠道页）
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
import * as SmsTemplateApi from '@/api/system/sms/smsTemplate'
import * as SmsChannelApi from '@/api/system/sms/smsChannel'
import { useConfirm } from '@/hooks/web/useConfirm'
import { formatDate } from '@/utils/formatTime'
import { defaultColumns } from './sms-template-columns'
import { commonStatusOptions } from '@/constants/commonStatus'
import SmsTemplateForm from './SmsTemplateForm.vue'
import SmsTemplateSendForm from './SmsTemplateSendForm.vue'

defineOptions({ name: 'SystemSmsTemplate' })

const message = useMessage()

const smsTypeOptions = [
  { label: '验证码', value: 1 },
  { label: '通知', value: 2 },
  { label: '营销', value: 3 }
]
const smsTypeLabelOf = (value: any) =>
  smsTypeOptions.find((o) => o.value === Number(value))?.label || '-'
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

/* ---------- 查询（DEC-MSG-005 恰好 4 条件） ---------- */
const advFields = computed<TnQueryField[]>(() => [
  { key: 'name', label: '模板名称', token: 'name', type: 'input', operators: OP_TEXT, placeholder: '请输入模板名称' },
  { key: 'code', label: '模板编码', token: 'code', type: 'input', operators: OP_TEXT, placeholder: '请输入模板编码' },
  { key: 'type', label: '短信类型', token: 'type', type: 'select', options: smsTypeOptions, operators: OP_ENUM },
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
  pageSize: 10,
  channels: [] as any[]
})

const channelOptions = computed(() => state.channels.map((c) => ({ label: c.signature, value: c.id })))
const channelNameOf = (row: any) => state.channels.find((c) => c.id === Number(row.channelId))?.signature || '-'

const conditionsOf = (src: Record<string, any>) =>
  Object.entries(src).map(([field, cond]) => ({ field, op: cond.op, value: cond.value, value2: cond.value2 }))

const advLabelOf = (key: string) => advFields.value.find((f) => f.key === key)?.label || key
const advValueLabelOf = (key: string, value: any) => {
  const options = key === 'type' ? smsTypeOptions : key === 'status' ? commonStatusOptions : undefined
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
    const data: any = await SmsTemplateApi.getSmsTemplatePage({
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

/* ---------- 工具条（新增模板主操作） ---------- */
const primaryAction = { key: 'create', label: '新增模板', icon: 'ep:plus' }

const { confirmState, confirmLoading, askConfirm, closeConfirm, runConfirm } = useConfirm()

/* ---------- 模板 CRUD / 删除 / 测试发送 ---------- */
const formRef = ref()
const sendRef = ref()

const openCreate = () => formRef.value?.open('create')
const openEdit = (row: any) => formRef.value?.open('update', row)
const openSend = (row: any) => sendRef.value?.open(row)

const askDeleteSmsTemplate = (row: any) => {
  askConfirm(
    '删除模板',
    `删除「${row.name}」前将校验发送记录：已有发送记录的模板禁删，如不再使用请先停用。`,
    async () => {
      await SmsTemplateApi.deleteSmsTemplate(row.id)
      message.success('模板已删除')
      await getList()
    }
  )
}

onMounted(async () => {
  getList()
  // 加载短信渠道列表（渠道名回显 + 表单下拉，原型态 mock 自给）
  state.channels = (await SmsChannelApi.getSimpleSmsChannelList()) || []
})
</script>

<template>
  <div class="app-container st-page" data-recipe="list-drawer">
    <section class="st-card st-card--query" data-gate="smsTplSearch">
      <TnSearch
        keyword-hint="支持模板名称、模板编码，多个关键字用逗号分隔"
        :conditions="activeConditions"
        @search="handleKeyword"
        @advanced="query.advancedVisible = true"
        @reset="resetQuery"
        @remove-condition="removeCondition"
      />
    </section>

    <section class="st-card">
      <div class="st-card-head">
        <div class="st-card-title">
          全部模板
          <span class="st-card-sub">共 <b>{{ state.total }}</b> 个模板</span>
        </div>
        <TnTableToolbar
          as-primary-bar
          :primary-action="primaryAction"
          data-gate="smsTplCreate"
          data-covers="smsTplColumns"
          @action="openCreate"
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
        :ops-width="170"
        ops-fixed="right"
      >
        <template #name="{ row }">
          <span data-token="name">{{ row.name }}</span>
        </template>
        <template #code="{ row }">
          <span data-token="code">{{ row.code }}</span>
        </template>
        <template #channelId="{ row }">
          <span data-token="channelId">{{ channelNameOf(row) }}</span>
        </template>
        <template #content="{ row }">
          <span data-token="content">{{ row.content }}</span>
        </template>
        <template #type="{ row }">
          <span data-token="type">{{ smsTypeLabelOf(row.type) }}</span>
        </template>
        <template #apiTemplateId="{ row }">
          <span data-token="apiTemplateId">{{ row.apiTemplateId || '-' }}</span>
        </template>
        <template #status="{ row }">
          <span data-token="status">
            <TnStatusTag :tone="row.status === 0 ? 'success' : 'info'" :text="row.status === 0 ? '启用' : '停用'" />
          </span>
        </template>
        <template #remark="{ row }">
          <span data-token="remark">{{ row.remark || '-' }}</span>
        </template>
        <template #createTime="{ row }">
          <span data-token="createTime">{{ formatTime(row.createTime) }}</span>
        </template>
        <template #ops="{ row }">
          <div class="ops-cell">
            <TnButton variant="text" data-gate="smsTplUpdate" @click="openEdit(row)">编辑</TnButton>
            <TnButton variant="text" data-gate="smsTplSend" @click="openSend(row)">测试发送</TnButton>
            <TnButton variant="text-danger" data-gate="smsTplDelete" @click="askDeleteSmsTemplate(row)">删除</TnButton>
          </div>
        </template>
      </TnTable>

      <div class="st-pager">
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
      data-gate="smsTplAdvanced"
      data-covers="name,code,type,status"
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

    <SmsTemplateForm ref="formRef" :channel-options="channelOptions" @success="getList" />
    <SmsTemplateSendForm ref="sendRef" @success="getList" />
  </div>
</template>

<style scoped lang="scss">
.st-page {
  padding: var(--page-pad);
  background: var(--tn-050);
  font-family: var(--tn-font);
}

.st-card {
  padding: 14px 16px;
  margin-bottom: 12px;
  border: 1px solid var(--tn-200);
  border-radius: var(--tn-radius-lg);
  background: var(--tn-0);
  box-shadow: var(--shadow);
}

.st-card--query {
  padding: 12px 16px;
  box-shadow: none;
}

.st-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
  flex-wrap: nowrap;
}

.st-card-title {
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

.st-card-sub {
  color: var(--tn-600);
  font-size: var(--fs-mini);
  font-weight: 400;

  b {
    color: var(--tn-primary);
    font-weight: 600;
  }
}

.st-pager {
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

.st-card :deep(.el-table .cell) {
  white-space: nowrap;
  text-overflow: ellipsis;
}

:deep(.el-table__cell.el-table-fixed-column--right) {
  border-left: 1px solid var(--tn-200);
  box-shadow: -6px 0 8px -8px var(--tn-400);
}
</style>
