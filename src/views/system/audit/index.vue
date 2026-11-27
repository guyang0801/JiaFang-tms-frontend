<script lang="ts" setup>
// 操作日志与审计 · 单页三 Tab 只读页（配方页：data-recipe 根容器 + 契约令牌/语义区）
// 口径来源：DESIGN.md §二/§三/§四/§六 + 产品需求-操作日志与审计 V1.0（DEC-LOG-001~004）
// Tab1 操作日志 / Tab2 登录日志 / Tab3 导出审计；全只读：无新增/编辑/删除（DEC-LOG-004）
// 页面层只调用组件库登记件，禁裸 el-*（prototype_gate 第②层 BLOCK）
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
import { TnTabs } from '@/components/TnTabs'
// 查询复用芋道原生 API（贴原生逻辑，用户 2026-11-27 指示）；仅通用导出任务走页面级 audit api
import { getOperateLogPage } from '@/api/system/operatelog'
import { getLoginLogPage } from '@/api/system/loginLog'
import { getSimpleUserList } from '@/api/system/user'
import * as AuditApi from '@/api/system/audit'
import type { ExportTaskSubmitVO } from '@/api/system/audit'
import { useConfirm } from '@/hooks/web/useConfirm'
import { useExportTask } from '@/hooks/web/useExportTask'
import { formatDate } from '@/utils/formatTime'
import { defaultColumns, loginLogColumns, exportTaskColumns } from './audit-columns'
import OperateLogDetail from './OperateLogDetail.vue'
import LoginLogDetail from './LoginLogDetail.vue'
import ExportTaskDetail from './ExportTaskDetail.vue'
import AuditExport from './AuditExport.vue'

defineOptions({ name: 'SystemAudit' })

const message = useMessage()

type TabKey = 'operate' | 'login' | 'export'
const activeTab = ref<TabKey>('operate')

const tabItems = [
  { key: 'operate', label: '操作日志' },
  { key: 'login', label: '登录日志' },
  { key: 'export', label: '导出审计' }
]

// 操作人选人选项：S5 接原生 /system/user/simple-list 真接口（原生 operatelog 同款交互）
const userOptions = ref<{ label: string; value: number }[]>([])

interface AuditQueryField {
  key: string
  label: string
  type: 'input' | 'select' | 'number' | 'date'
  options?: { label: string; value: any }[]
  token?: string
}

const TAB_META = computed<
  Record<
    TabKey,
    {
      title: string
      sub: string
      empty: string
      keywordHint: string
      searchFields: AuditQueryField[]
    }
  >
>(() => ({
  operate: {
    title: '操作日志',
    sub: '系统管理域写操作全留痕，含操作人/IP/前后值',
    empty: '暂无操作日志',
    keywordHint: '支持操作人、操作模块、操作名、操作内容关键字，多个关键字用逗号分隔',
    // 查询字段口径 = 原生 OperateLogPageReqVO：操作人为 userId 选人，其余模拟匹配
    searchFields: [
      { key: 'userId', label: '操作人', type: 'select', options: userOptions.value },
      { key: 'type', label: '操作模块', type: 'input' },
      { key: 'subType', label: '操作名', type: 'input' },
      { key: 'action', label: '操作内容', type: 'input' },
      { key: 'bizId', label: '业务编号', type: 'number' },
      { key: 'createTime', label: '操作时间', type: 'date' }
    ]
  },
  login: {
    title: '登录日志',
    sub: '登录/登出/登录失败流水，异常登录可按结果与 IP 筛查',
    empty: '暂无登录日志',
    keywordHint: '支持用户账号、登录 IP 关键字，多个关键字用逗号分隔',
    // 查询字段口径 = 原生 LoginLogPageReqVO：登录结果对应原生 status 布尔
    searchFields: [
      { key: 'username', label: '用户账号', type: 'input' },
      { key: 'userIp', label: '登录IP', type: 'input' },
      { key: 'status', label: '登录结果', type: 'select', options: [
        { label: '成功', value: 'true' },
        { label: '失败', value: 'false' }
      ], token: 'result' },
      { key: 'createTime', label: '登录时间', type: 'date' }
    ]
  },
  export: {
    title: '导出审计',
    sub: '全系统导出任务流水：导出人/条数/筛选条件/脱敏标记可核（M8-07）',
    empty: '暂无导出记录。在任意列表页提交导出后，这里会留一条可核对记录',
    keywordHint: '支持导出人、来源模块关键字，多个关键字用逗号分隔',
    searchFields: [
      { key: 'exporterName', label: '导出人', type: 'input' },
      { key: 'sourceModule', label: '来源模块', type: 'input' },
      { key: 'taskStatus', label: '任务状态', type: 'select', options: [
        { label: '处理中', value: '处理中' },
        { label: '成功', value: '成功' },
        { label: '失败', value: '失败' }
      ] },
      { key: 'createTime', label: '提交时间', type: 'date' }
    ]
  }
}))

const loading = ref(false)
const list = ref<any[]>([])
const total = ref(0)

const pager = reactive({ pageNo: 1, pageSize: 10 })
const keyword = ref('')
interface AdvCond {
  op: string
  value?: any
  value2?: any
}
const advancedConditions = reactive<Record<string, AdvCond>>({})

const formatTime = (value?: string | number) => (value ? formatDate(value, 'YYYY-MM-DD HH:mm') : '-')

/* ---------- Tab 切换（登记件 TnButton 做分段切换器；切换即清空查询条件并按新 Tab 重查） ---------- */
const switchTab = (tab: TabKey) => {
  if (activeTab.value === tab) return
  activeTab.value = tab
  keyword.value = ''
  Object.keys(advancedConditions).forEach((k) => delete advancedConditions[k])
  syncColumnState()
  handleQuery()
}

/* ---------- 列定义与列设置（每 Tab 一组配置状态；锁定列不参与配置） ---------- */
const columnsOf = (tab: TabKey) =>
  tab === 'operate' ? defaultColumns : tab === 'login' ? loginLogColumns : exportTaskColumns

const configurableColumns = computed(() =>
  columnsOf(activeTab.value)
    .filter((col: any) => !!col.prop)
    .map((col: any) => ({ prop: col.prop, label: col.label, token: col.token }))
)
const defaultVisibleProps = computed(() =>
  columnsOf(activeTab.value)
    .filter((col: any) => !!col.prop && col.visible !== false)
    .map((col: any) => col.prop)
)

const columnVisible = ref(false)
const visibleProps = ref<string[]>([...defaultVisibleProps.value])
const columnOrder = ref<string[]>([])
const fixedProps = ref<Record<string, 'left' | 'right' | ''>>({})

const syncColumnState = () => {
  visibleProps.value = [...defaultVisibleProps.value]
  columnOrder.value = configurableColumns.value.map((col: any) => col.prop)
  fixedProps.value = {}
}
syncColumnState()

const activeTableColumns = computed(() => {
  const cols = columnsOf(activeTab.value)
  const locked = cols.filter((col: any) => !col.prop)
  const body: any[] = []
  for (const prop of columnOrder.value) {
    if (!visibleProps.value.includes(prop)) continue
    const col: any = cols.find((c: any) => c.prop === prop)
    if (!col) continue
    const side = fixedProps.value[prop]
    body.push(side ? { ...col, fixed: side } : { ...col, fixed: false })
  }
  return [...locked, ...body]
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

/* ---------- 高级搜索（抽屉本体为登记件 TnQueryDrawer；字段=原生 PageReqVO 口径，随 Tab 切换） ---------- */
const advancedVisible = ref(false)

const advFields = computed<TnQueryField[]>(() =>
  TAB_META.value[activeTab.value].searchFields.map((f) => {
    if (f.type === 'date') {
      return { key: f.key, label: f.label, token: f.token, type: 'date' as const, operators: OP_DATE, placeholder: '请选择日期' }
    }
    if (f.type === 'select') {
      return { key: f.key, label: f.label, token: f.token, type: 'select' as const, options: f.options, operators: OP_ENUM }
    }
    return { key: f.key, label: f.label, token: f.token, type: 'input' as const, operators: OP_TEXT, placeholder: '请输入' }
  })
)

const advLabelOf = (key: string) => advFields.value.find((f) => f.key === key)?.label || key
const advValueLabel = (key: string, value: any) => String(value)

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

/* ---------- 列表查询（贴原生：PageReqVO 平铺字段；keyword 为项目 TnSearch 既定扩展，S5 后端轻量支持） ---------- */
const pageApiOf = (tab: TabKey) =>
  tab === 'operate' ? getOperateLogPage : tab === 'login' ? getLoginLogPage : AuditApi.getExportTaskPage

const buildParams = (pageNo: number, pageSize: number): Record<string, any> => {
  const cond = advancedConditions
  const eq = (key: string) => cond[key]?.value
  const range = (key: string) => (cond[key] ? [cond[key].value, cond[key].value2] : undefined)
  if (activeTab.value === 'operate') {
    // 原生 OperateLogPageReqVO：userId/type/subType/action/bizId/createTime[]
    return {
      pageNo,
      pageSize,
      keyword: keyword.value || undefined,
      userId: eq('userId'),
      type: eq('type'),
      subType: eq('subType'),
      action: eq('action'),
      bizId: eq('bizId'),
      createTime: range('createTime')
    }
  }
  if (activeTab.value === 'login') {
    // 原生 LoginLogPageReqVO：username/userIp/status(布尔)/createTime[]
    const status = eq('status')
    return {
      pageNo,
      pageSize,
      keyword: keyword.value || undefined,
      username: eq('username'),
      userIp: eq('userIp'),
      status: status === undefined || status === '' ? undefined : status === 'true',
      createTime: range('createTime')
    }
  }
  // 通用导出任务（新能力，平铺字段风格与原生一致）
  return {
    pageNo,
    pageSize,
    keyword: keyword.value || undefined,
    exporterName: eq('exporterName'),
    sourceModule: eq('sourceModule'),
    taskStatus: eq('taskStatus'),
    createTime: range('createTime')
  }
}

const getList = async () => {
  loading.value = true
  try {
    const data: any = await pageApiOf(activeTab.value)(buildParams(pager.pageNo, pager.pageSize))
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

/* ---------- 主操作按钮条（登记件 TnTableToolbar）：只读视图仅 导出 | 列设置 刷新 ---------- */
const toolbarActions: TnToolbarAction[] = [{ key: 'export', label: '导出', icon: 'ep:download', always: true }]

const onToolbarAction = (key: string) => {
  if (key === 'export') handleExport()
}

/* ---------- 二次确认（仅导出）：状态机在 useConfirm，弹窗是登记件 TnDialog ---------- */
const { confirmState, confirmLoading, askConfirm, closeConfirm, runConfirm } = useConfirm()
const exportTask = useExportTask<AuditApi.ExportTaskSubmitVO>({
  submit: AuditApi.createExportTask,
  query: async (id: string) => {
    const task: any = await AuditApi.getExportTask(id)
    return { status: task?.taskStatus || '处理中', summary: task?.failReason || `共 ${task?.exportCount ?? '-'} 条` }
  },
  download: (id: string) => AuditApi.downloadExportTask(id)
})

const currentSourceModule = computed(() => `${activeTab.value}-log`)

const handleExport = () => {
  askConfirm(
    '导出当前筛选结果',
    '导出走任务中心异步生成 .xlsx（敏感字段按权限脱敏），完成后可在任务中心下载；本次导出会记入「导出审计」。',
    async () => {
      const params = buildParams(1, 10000)
      const condText = activeConditions.value.map((c) => c.label).join('；') || '无筛选条件'
      await exportTask.submitExport(
        {
          sourceModule: currentSourceModule.value,
          fileName: `${TAB_META.value[activeTab.value].title}.xlsx`,
          filterCondition: condText,
          params
        },
        `${TAB_META.value[activeTab.value].title}.xlsx`
      )
      exportDrawerRef.value?.open()
      message.success('导出任务已提交，已完成留痕')
    },
    false
  )
}

/* ---------- 详情抽屉 / 导出任务中心 ---------- */
const operateDetailRef = ref()
const loginDetailRef = ref()
const exportTaskDetailRef = ref()
const exportDrawerRef = ref()

const openDetail = (row: any) => {
  if (activeTab.value === 'operate') operateDetailRef.value?.open(row)
  else if (activeTab.value === 'login') loginDetailRef.value?.open(row)
  else exportTaskDetailRef.value?.open(row)
}

onMounted(() => {
  // 操作人选人下拉：原生 simple-list（S5 毕业，替代 S3 静态 mock）
  getSimpleUserList().then((users) => {
    userOptions.value = users.map((u) => ({ label: u.nickname, value: u.id }))
  })
  getList()
})
</script>

<template>
  <div class="app-container audit-page" data-recipe="list-tabs">
    <!-- 页签：登记件 TnTabs（2026-11-27 新增登记，贴原生 el-tabs 交互；替代被否决的 TnButton 分段器） -->
    <section class="audit-card audit-header">
      <div class="audit-tabs">
        <TnTabs
          :model-value="activeTab"
          :tabs="tabItems"
          data-gate="auditTabs"
          @update:model-value="(k: string) => switchTab(k as TabKey)"
        />
        <span class="audit-tabs-hint">全系统操作留痕 · 只读视图 · 日志不可删除</span>
      </div>
    </section>

    <!-- 查询区 -->
    <section class="audit-card audit-card--query" data-gate="auditSearch">
      <TnSearch
        :keyword-hint="TAB_META[activeTab].keywordHint"
        :conditions="activeConditions"
        @search="handleKeyword"
        @advanced="advancedVisible = true"
        @reset="resetQuery"
        @remove-condition="removeCondition"
      />
    </section>

    <!-- 列表：标题在左，导出按钮同行在右 -->
    <section class="audit-card">
      <div class="audit-card-head">
        <div class="audit-card-title">
          {{ TAB_META[activeTab].title }}
          <span class="audit-card-sub">共 <b>{{ total }}</b> 条 · {{ TAB_META[activeTab].sub }}</span>
        </div>
        <TnTableToolbar
          as-primary-bar
          :actions="toolbarActions"
          show-export
          data-gate="auditExport"
          data-covers="auditColumns"
          @action="onToolbarAction"
          @refresh="getList"
          @export="handleExport"
          @columns="columnVisible = true"
        />
      </div>

      <TnTable
        v-if="activeTab === 'operate'"
        :columns="activeTableColumns"
        :data="list"
        :loading="loading"
        row-key="id"
        sticky-header
        :ops-width="88"
        ops-fixed="right"
      >
        <template #empty>
          <div class="audit-empty"><p>{{ TAB_META[activeTab].empty }}</p></div>
        </template>
        <template #userName="{ row }">
          <span data-token="userName">{{ row.userName || '-' }}</span>
        </template>
        <template #action="{ row }">
          <span class="audit-action-text" data-token="action">{{ row.action || '-' }}</span>
        </template>
        <template #createTime="{ row }">
          <span data-token="createTime">{{ formatTime(row.createTime) }}</span>
        </template>
        <template #ops="{ row }">
          <div class="ops-cell">
            <TnButton variant="text" data-gate="operateDetail" @click="openDetail(row)">详情</TnButton>
          </div>
        </template>
      </TnTable>

      <TnTable
        v-else-if="activeTab === 'login'"
        :columns="activeTableColumns"
        :data="list"
        :loading="loading"
        row-key="id"
        sticky-header
        :ops-width="88"
        ops-fixed="right"
      >
        <template #empty>
          <div class="audit-empty"><p>{{ TAB_META[activeTab].empty }}</p></div>
        </template>
        <template #logType="{ row }">
          <span data-token="logType">{{ row.logType || '-' }}</span>
        </template>
        <template #username="{ row }">
          <span data-token="username">{{ row.username || '-' }}</span>
        </template>
        <template #result="{ row }">
          <TnStatusTag
            :tone="row.result === '成功' ? 'success' : 'danger'"
            :text="row.result || '-'"
          />
        </template>
        <template #createTime="{ row }">
          <span data-token="createTime">{{ formatTime(row.createTime) }}</span>
        </template>
        <template #ops="{ row }">
          <div class="ops-cell">
            <TnButton variant="text" data-gate="loginDetail" @click="openDetail(row)">详情</TnButton>
          </div>
        </template>
      </TnTable>

      <TnTable
        v-else
        :columns="activeTableColumns"
        :data="list"
        :loading="loading"
        row-key="id"
        sticky-header
        :ops-width="88"
        ops-fixed="right"
      >
        <template #empty>
          <div class="audit-empty"><p>{{ TAB_META[activeTab].empty }}</p></div>
        </template>
        <template #taskStatus="{ row }">
          <TnStatusTag
            :tone="row.taskStatus === '成功' ? 'success' : row.taskStatus === '失败' ? 'danger' : 'primary'"
            :text="row.taskStatus || '-'"
          />
        </template>
        <template #masked="{ row }">
          <span data-token="masked">
            <TnStatusTag :tone="row.masked ? 'success' : 'danger'" :text="row.masked ? '已脱敏' : '未脱敏'" />
          </span>
        </template>
        <template #createTime="{ row }">
          <span data-token="createTime">{{ formatTime(row.createTime) }}</span>
        </template>
        <template #ops="{ row }">
          <div class="ops-cell">
            <TnButton variant="text" data-gate="exportDetail" @click="openDetail(row)">详情</TnButton>
          </div>
        </template>
      </TnTable>

      <div class="audit-pager">
        <TnPagination
          :total="total"
          :page="pager.pageNo"
          :page-size="pager.pageSize"
          @update:page="onPageChange"
          @update:pageSize="onSizeChange"
        />
      </div>
    </section>

    <!-- 高级搜索：登记件 TnQueryDrawer，字段随 Tab 自适应 -->
    <TnQueryDrawer
      :model-value="advancedVisible"
      title="高级搜索"
      :size="680"
      :column-count="1"
      :fields="advFields"
      :conditions="advConditions"
      tip="条件一字段一行；留空的条件不参与查询"
      data-gate="auditAdvanced"
      data-covers="bizId,traceId"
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
      @change="
        (payload: any) => {
          onColumnChange(payload)
        }
      "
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

    <!-- 详情 / 任务中心抽屉 -->
    <OperateLogDetail ref="operateDetailRef" />
    <LoginLogDetail ref="loginDetailRef" />
    <ExportTaskDetail ref="exportTaskDetailRef" />
    <AuditExport ref="exportDrawerRef" :tasks="exportTask.tasks.value" :download-task="exportTask.downloadTask" />
  </div>
</template>

<style scoped lang="scss">
.audit-page {
  padding: var(--page-pad);
  background: var(--tn-050);
  font-family: var(--tn-font);
}

.audit-card {
  padding: 14px 16px;
  margin-bottom: 12px;
  border: 1px solid var(--tn-200);
  border-radius: var(--tn-radius-lg);
  background: var(--tn-0);
  box-shadow: var(--shadow);
}

.audit-header {
  padding: 10px 16px;
  box-shadow: none;
}

.audit-tabs {
  display: flex;
  align-items: center;
  gap: 8px;
}

.audit-tabs-hint {
  margin-left: 12px;
  color: var(--tn-500);
  font-size: var(--fs-mini);
}

.audit-card--query {
  padding: 12px 16px;
  box-shadow: none;
}

.audit-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
  flex-wrap: nowrap;
}

.audit-card-title {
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

.audit-card-sub {
  color: var(--tn-600);
  font-size: var(--fs-mini);
  font-weight: 400;

  b {
    color: var(--tn-primary);
    font-weight: 600;
  }
}

.audit-empty {
  padding: 28px 0 22px;
  color: var(--tn-600);
  font-size: var(--fs-aux);

  p {
    margin: 0;
  }
}

.audit-action-text {
  display: inline-block;
  max-width: 100%;
  overflow: hidden;
  color: var(--tn-800);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.audit-pager {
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

.audit-card :deep(.el-table .cell) {
  white-space: nowrap;
  text-overflow: ellipsis;
}

:deep(.el-table__cell.el-table-fixed-column--right) {
  border-left: 1px solid var(--tn-200);
  box-shadow: -6px 0 8px -8px var(--tn-400);
}
</style>
