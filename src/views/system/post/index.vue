<script lang="ts" setup>
// 岗位管理 · 列表页（配方页：data-recipe 根容器 + 契约令牌/语义区 + 静态列常量）
// 口径来源：DESIGN.md §二/§三/§四/§六 + 产品需求-岗位管理 V1.0（DEC-POST-001~003）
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
import * as PostApi from '@/api/system/post'
import { useConfirm } from '@/hooks/web/useConfirm'
import { useExportTask } from '@/hooks/web/useExportTask'
import { formatDate } from '@/utils/formatTime'
import { defaultColumns } from './post-columns'
import { commonStatusMetaOf, commonStatusOptions } from '@/constants/commonStatus'
import PostForm from './PostForm.vue'
import PostDetail from './PostDetail.vue'
import PostImport from './PostImport.vue'

defineOptions({ name: 'SystemPost' })

const message = useMessage()

const loading = ref(false)
const list = ref<any[]>([])
const total = ref(0)
const checkedIds = ref<number[]>([])

const pager = reactive({ pageNo: 1, pageSize: 10 })

// 关键字 + 高级条件：高级字段随「列设置可见业务列」自适应，条件结构 { op, value }
const keyword = ref('')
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
const getList = async () => {
  loading.value = true
  try {
    const params: PostApi.PostPageReqVO = {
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
    const data: any = await PostApi.getPostPage(params)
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

/* ---------- 主操作按钮条（登记件 TnTableToolbar）：新增 | 批量删除 | 列设置 刷新 ---------- */
const primaryAction = { key: 'create', label: '新增岗位', icon: 'ep:plus' }
const toolbarActions: TnToolbarAction[] = [
  { key: 'import', label: '导入', icon: 'ep:upload', always: true },
  { key: 'export', label: '导出', icon: 'ep:download', always: true },
  { key: 'delete', label: '批量删除', icon: 'ep:delete', variant: 'danger', always: false }
]

const onToolbarAction = (key: string) => {
  if (key === 'create') openCreate()
  else if (key === 'import') openImport()
  else if (key === 'export') handleExport()
  else if (key === 'delete') askDeleteBatch()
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

const onSelectionChange = (rows: any[]) => {
  checkedIds.value = rows.map((row) => row.id)
}

/* ---------- 表单 / 详情 / 导入抽屉 ---------- */
const formRef = ref()
const detailRef = ref()
const importRef = ref()

const openCreate = () => formRef.value?.open('create')
const openEdit = (row: any) => formRef.value?.open('update', row)
const openDetail = (row: any) => detailRef.value?.open(row)
const openImport = () => importRef.value?.open('import')

/* ---------- 二次确认（启停/删除/批量删除/导出）：状态机在 useConfirm，弹窗是登记件 TnDialog ---------- */
const { confirmState, confirmLoading, askConfirm, closeConfirm, runConfirm } = useConfirm()
const exportTask = useExportTask<PostApi.PostPageReqVO>({
  submit: PostApi.createExportTask,
  query: PostApi.getExportTask,
  download: PostApi.downloadExportTask
})

const toggleStatus = (row: any) => {
  const nextStatus = row.status === 0 ? 1 : 0
  const isStop = nextStatus === 1
  askConfirm(
    isStop ? '停用岗位' : '启用岗位',
    isStop
      ? `停用「${row.name}」后，该岗位不可再被新用户关联；已有用户引用的岗位请先解除引用。`
      : `启用「${row.name}」后，该岗位即可被新用户关联。`,
    async () => {
      await PostApi.updatePost({ ...row, status: nextStatus } as any)
      message.success(isStop ? '岗位已停用' : '岗位已启用')
      await getList()
    },
    isStop
  )
}

const removeOne = async (row: any) => {
  await PostApi.deletePost(row.id)
  message.success('岗位已删除')
  await getList()
}

const askDelete = (row: any) => {
  if (row.status === 0) {
    message.warning('启用中的岗位不可删除，请先停用')
    return
  }
  askConfirm(
    '删除岗位',
    `删除「${row.name}」后：列表移除、不可恢复；岗位编码不回收。`,
    () => removeOne(row)
  )
}

const askDeleteBatch = () => {
  if (!checkedIds.value.length) {
    message.warning('请先勾选要删除的岗位')
    return
  }
  const ids = [...checkedIds.value]
  askConfirm(
    '批量删除岗位',
    `将逐条校验后删除选中的 ${ids.length} 个岗位：启用中的岗位会被跳过。`,
    async () => {
      await PostApi.deletePostList(ids)
      checkedIds.value = []
      message.success('批量删除已提交')
      await getList()
    }
  )
}

/* ---------- 导出：公共 useExportTask → 后端异步任务 → 任务中心展示 ---------- */
const handleExport = () => {
  askConfirm(
    '导出当前筛选结果',
    '导出走任务中心异步生成 .xlsx，完成后可在任务中心下载。',
    async () => {
      const params: PostApi.PostPageReqVO = {
        pageNo: 1,
        pageSize: 10000,
        keyword: keyword.value || undefined,
        conditions: Object.entries(advancedConditions).map(([field, cond]) => ({
          field,
          op: cond.op,
          value: cond.value,
          value2: cond.value2
        }))
      }
      const task = await exportTask.submitExport(params, '岗位列表.xlsx')
      importRef.value?.addTask(task)
      importRef.value?.open('task')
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
  <div class="app-container post-page" data-recipe="list-drawer">
    <!-- 查询区 -->
    <section class="post-card post-card--query" data-gate="postSearch">
      <TnSearch
        keyword-hint="支持岗位名称、岗位编码，多个关键字用逗号分隔"
        :conditions="activeConditions"
        @search="handleKeyword"
        @advanced="advancedVisible = true"
        @reset="resetQuery"
        @remove-condition="removeCondition"
      />
    </section>

    <!-- 列表：标题在左，主操作按钮同行在右 -->
    <section class="post-card">
      <div class="post-card-head">
        <div class="post-card-title">
          全部岗位
          <span class="post-card-sub">共 <b>{{ total }}</b> 个岗位</span>
          <span v-if="checkedIds.length" class="post-card-selected">
            已选 <b>{{ checkedIds.length }}</b> 项
          </span>
        </div>
        <TnTableToolbar
          as-primary-bar
          :primary-action="primaryAction"
          :selected-count="checkedIds.length"
          :actions="toolbarActions"
          show-import
          show-export
          data-gate="postCreate"
          data-covers="postColumns,postImport,postExport"
          @action="onToolbarAction"
          @refresh="getList"
          @import="openImport"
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
        :ops-width="168"
        ops-fixed="right"
        @selection-change="onSelectionChange"
      >
        <template #empty>
          <div class="post-empty">
            <p>暂无岗位数据</p>
            <div class="post-empty-actions">
              <TnButton variant="primary" @click="openCreate">新增岗位</TnButton>
              <TnButton @click="openImport">导入岗位</TnButton>
            </div>
          </div>
        </template>
        <template #name="{ row }">
          <TnButton variant="text" class="post-name-link" data-gate="postDetail" @click="openDetail(row)">
            {{ row.name }}
          </TnButton>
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
            <TnButton variant="text" data-gate="postUpdate" @click="openEdit(row)">编辑</TnButton>
            <TnButton variant="text" data-gate="postToggle" @click="toggleStatus(row)">
              {{ row.status === 0 ? '停用' : '启用' }}
            </TnButton>
            <TnButton variant="text-danger" data-gate="postDelete" @click="askDelete(row)">删除</TnButton>
          </div>
        </template>
      </TnTable>

      <div class="post-pager">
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
      data-gate="postAdvanced"
      data-covers="status,createTime"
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

    <!-- 表单 / 详情 / 导入导出抽屉 -->
    <PostForm ref="formRef" @success="getList" />
    <PostDetail ref="detailRef" />
    <PostImport ref="importRef" :download-task="exportTask.downloadTask" />
  </div>
</template>

<style scoped lang="scss">
.post-page {
  padding: var(--page-pad);
  background: var(--tn-050);
  font-family: var(--tn-font);
}

.post-card {
  padding: 14px 16px;
  margin-bottom: 12px;
  border: 1px solid var(--tn-200);
  border-radius: var(--tn-radius-lg);
  background: var(--tn-0);
  box-shadow: var(--shadow);
}

.post-card--query {
  padding: 12px 16px;
  box-shadow: none;
}

.post-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
  flex-wrap: nowrap;
}

.post-card-title {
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

.post-card-sub {
  color: var(--tn-600);
  font-size: var(--fs-mini);
  font-weight: 400;

  b {
    color: var(--tn-primary);
    font-weight: 600;
  }
}

.post-card-selected {
  padding-left: 8px;
  border-left: 1px solid var(--tn-200);
  color: var(--tn-primary);
  font-size: var(--fs-mini);
  font-weight: 400;

  b {
    font-weight: 600;
  }
}

.post-empty {
  padding: 28px 0 22px;
  color: var(--tn-600);
  font-size: var(--fs-aux);

  p {
    margin: 0 0 12px;
  }
}

.post-empty-actions {
  display: flex;
  justify-content: center;
  gap: 8px;
}

.post-name-link {
  max-width: 148px;
  overflow: hidden;
  color: var(--tn-primary);
  text-overflow: ellipsis;
  white-space: nowrap;

  &:hover {
    text-decoration: underline;
  }
}

.post-pager {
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

.post-card :deep(.el-table .cell) {
  white-space: nowrap;
  text-overflow: ellipsis;
}

:deep(.el-table__cell.el-table-fixed-column--right) {
  border-left: 1px solid var(--tn-200);
  box-shadow: -6px 0 8px -8px var(--tn-400);
}
</style>
