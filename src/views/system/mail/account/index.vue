<script lang="ts" setup>
// 邮箱账号 · 就地 Tn 化（CRUD 页；原生菜单 /system/mail-account）
// 口径：产品需求-消息中心 V1.2（DEC-MSG-005）——纯 CRUD：新增/编辑/删除，无测试发送；
//       密码为敏感凭据列表不回显明文；SSL/STARTTLS 布尔开关；SMTP 端口 1~65535
import { computed, onMounted, reactive, ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnColumnSetting } from '@/components/TnColumnSetting'
import { TnDialog } from '@/components/TnDialog'
import { TnPagination } from '@/components/TnPagination'
import { TnQueryDrawer } from '@/components/TnQueryDrawer'
import type { TnQueryField } from '@/components/TnQueryDrawer'
import { OP_DATE, OP_TEXT } from '@/components/TnQueryDrawer'
import { TnSearch } from '@/components/TnSearch'
import { TnStatusTag } from '@/components/TnStatusTag'
import { TnTable } from '@/components/TnTable'
import { TnTableToolbar } from '@/components/TnTableToolbar'
import * as MailAccountApi from '@/api/system/mail/account'
import { useConfirm } from '@/hooks/web/useConfirm'
import { formatDate } from '@/utils/formatTime'
import { defaultColumns } from './mail-account-columns'
import MailAccountForm from './MailAccountForm.vue'

defineOptions({ name: 'SystemMailAccount' })

const message = useMessage()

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

/* ---------- 查询（原生口径恰好 3 条件：邮箱/用户名/创建时间） ---------- */
const advFields = computed<TnQueryField[]>(() => [
  { key: 'mail', label: '邮箱', token: 'mail', type: 'input', operators: OP_TEXT, placeholder: '请输入邮箱' },
  { key: 'username', label: '用户名', token: 'username', type: 'input', operators: OP_TEXT, placeholder: '请输入用户名' },
  { key: 'createTime', label: '创建时间', token: 'createTime', type: 'date', operators: OP_DATE, placeholder: '请选择日期' }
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
const advValueLabelOf = (_key: string, value: any) => String(value)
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
    const data: any = await MailAccountApi.getMailAccountPage({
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

/* ---------- 工具条（新增账号主操作） ---------- */
const primaryAction = { key: 'create', label: '新增账号', icon: 'ep:plus' }

const { confirmState, confirmLoading, askConfirm, closeConfirm, runConfirm } = useConfirm()

/* ---------- 邮箱账号 CRUD ---------- */
const formRef = ref()

const openCreate = () => formRef.value?.open('create')
const openEdit = (row: any) => formRef.value?.open('update', row)

const askDeleteAccount = (row: any) => {
  askConfirm('删除邮箱账号', `删除「${row.mail}」后，引用该账号的邮件模板将无法发送，操作不可恢复。`, async () => {
    await MailAccountApi.deleteMailAccount(row.id)
    message.success('邮箱账号已删除')
    await getList()
  })
}

onMounted(() => {
  getList()
})
</script>

<template>
  <div class="app-container ma-page" data-recipe="list-drawer">
    <section class="ma-card ma-card--query" data-gate="mailAcSearch">
      <TnSearch
        keyword-hint="支持邮箱、用户名、SMTP 服务器域名，多个关键字用逗号分隔"
        :conditions="activeConditions"
        @search="handleKeyword"
        @advanced="query.advancedVisible = true"
        @reset="resetQuery"
        @remove-condition="removeCondition"
      />
    </section>

    <section class="ma-card">
      <div class="ma-card-head">
        <div class="ma-card-title">
          全部邮箱账号
          <span class="ma-card-sub">共 <b>{{ state.total }}</b> 个账号</span>
        </div>
        <TnTableToolbar
          as-primary-bar
          :primary-action="primaryAction"
          data-gate="mailAcCreate"
          data-covers="mailAcColumns"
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
        :ops-width="120"
        ops-fixed="right"
      >
        <template #mail="{ row }">
          <span data-token="mail">{{ row.mail }}</span>
        </template>
        <template #username="{ row }">
          <span data-token="username">{{ row.username }}</span>
        </template>
        <template #host="{ row }">
          <span data-token="host">{{ row.host }}</span>
        </template>
        <template #port="{ row }">
          <span data-token="port">{{ row.port ?? '-' }}</span>
        </template>
        <template #sslEnable="{ row }">
          <span data-token="sslEnable">
            <TnStatusTag :tone="row.sslEnable ? 'success' : 'info'" :text="row.sslEnable ? '开启' : '关闭'" />
          </span>
        </template>
        <template #starttlsEnable="{ row }">
          <span data-token="starttlsEnable">
            <TnStatusTag :tone="row.starttlsEnable ? 'success' : 'info'" :text="row.starttlsEnable ? '开启' : '关闭'" />
          </span>
        </template>
        <template #createTime="{ row }">
          <span data-token="createTime">{{ formatTime(row.createTime) }}</span>
        </template>
        <template #ops="{ row }">
          <div class="ops-cell">
            <TnButton variant="text" data-gate="mailAcUpdate" @click="openEdit(row)">编辑</TnButton>
            <TnButton variant="text-danger" data-gate="mailAcDelete" @click="askDeleteAccount(row)">删除</TnButton>
          </div>
        </template>
      </TnTable>

      <div class="ma-pager">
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
      data-gate="mailAcAdvanced"
      data-covers="mail,username,createTime"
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

    <MailAccountForm ref="formRef" @success="getList" />
  </div>
</template>

<style scoped lang="scss">
.ma-page {
  padding: var(--page-pad);
  background: var(--tn-050);
  font-family: var(--tn-font);
}

.ma-card {
  padding: 14px 16px;
  margin-bottom: 12px;
  border: 1px solid var(--tn-200);
  border-radius: var(--tn-radius-lg);
  background: var(--tn-0);
  box-shadow: var(--shadow);
}

.ma-card--query {
  padding: 12px 16px;
  box-shadow: none;
}

.ma-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
  flex-wrap: nowrap;
}

.ma-card-title {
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

.ma-card-sub {
  color: var(--tn-600);
  font-size: var(--fs-mini);
  font-weight: 400;

  b {
    color: var(--tn-primary);
    font-weight: 600;
  }
}

.ma-pager {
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

.ma-card :deep(.el-table .cell) {
  white-space: nowrap;
  text-overflow: ellipsis;
}

:deep(.el-table__cell.el-table-fixed-column--right) {
  border-left: 1px solid var(--tn-200);
  box-shadow: -6px 0 8px -8px var(--tn-400);
}
</style>
