<script lang="ts" setup>
// 用户选择器公共块：部门树 + 组合搜索（关键字 + 高级搜索抽屉）+ 表头全选/清空（仅当前筛选集）。
// 角色成员批量添加等场景调用；页面禁再手搓用户选择弹窗（收编自 UserSelectDialogV2）。
import { computed, nextTick, reactive, ref } from 'vue'
import { ElRadio, ElTable, ElTableColumn, ElTree } from 'element-plus'
import { TnButton } from '@/components/TnButton'
import { TnDrawer } from '@/components/TnDrawer'
import { TnPagination } from '@/components/TnPagination'
import { TnQueryDrawer } from '@/components/TnQueryDrawer'
import type { TnQueryField } from '@/components/TnQueryDrawer'
import { OP_ENUM, OP_TEXT } from '@/components/TnQueryDrawer'
import { TnSearch } from '@/components/TnSearch'
import * as DeptApi from '@/api/system/dept'
import * as PostApi from '@/api/system/post'
import * as UserApi from '@/api/system/user'
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import { handleTree } from '@/utils/tree'

defineOptions({ name: 'TnUserPicker' })

type PickerUser = UserApi.UserVO & { deptName?: string; disabled?: boolean }

const props = withDefaults(
  defineProps<{
    title?: string
    multiple?: boolean // true 多选（表头复选框），false 单选（radio）
    deptId?: number // 初始部门 ID
  }>(),
  { title: '选择用户', multiple: true, deptId: undefined }
)

const emit = defineEmits<{
  selected: [rows: PickerUser[]]
}>()

const message = useMessage()

const visible = ref(false)
const loading = ref(false)
const deptTree = ref<DeptApi.DeptVO[]>([])
const postOptions = ref<{ label: string; value: number }[]>([])
const list = ref<PickerUser[]>([])
const total = ref(0)
const preSelectedIds = ref<number[]>([])
const preDisabledIds = ref<number[]>([])
const selectedRows = ref<PickerUser[]>([])
const selectedRadioId = ref<number>()
const tableRef = ref()
const deptTreeRef = ref()

const statusOptions = getIntDictOptions(DICT_TYPE.COMMON_STATUS)

const queryParams = ref({
  pageNo: 1,
  pageSize: 10,
  keyword: undefined as string | undefined,
  postId: undefined as number | undefined,
  status: undefined as number | undefined,
  deptId: undefined as number | undefined
})

/* ---------- 组合搜索：关键字（账号/姓名模糊） + 高级搜索抽屉（姓名/手机号/岗位/状态，操作符模式） ---------- */
const advancedVisible = ref(false)
const advancedConditions = reactive<Record<string, any>>({})

const advFields = computed<TnQueryField[]>(() => [
  { key: 'nickname', label: '姓名', type: 'input', operators: OP_TEXT, placeholder: '请输入姓名（模糊）' },
  { key: 'mobile', label: '手机号', type: 'input', operators: OP_TEXT, placeholder: '请输入手机号' },
  { key: 'postId', label: '岗位', type: 'select', options: postOptions.value, operators: OP_ENUM },
  { key: 'status', label: '状态', type: 'select', options: statusOptions, operators: OP_ENUM }
])

// TnSearch 关键字框下方的已选条件 tag
const activeConditions = computed(() =>
  Object.entries(advancedConditions).map(([key, cond]) => {
    const field = advFields.value.find((f) => f.key === key)
    const opLabel = field?.operators?.find((o) => o.value === cond.op)?.label || cond.op
    const valueLabel =
      field?.type === 'select'
        ? (field.options || []).find((o) => o.value === cond.value)?.label ?? String(cond.value)
        : String(cond.value)
    return { key, label: `${field?.label || key}：${opLabel} ${valueLabel}` }
  })
)

const removeCondition = (index: number) => {
  const key = Object.keys(advancedConditions)[index]
  if (!key) return
  delete advancedConditions[key]
  handleQuery()
}

/** 打开弹窗；selectedIds 用于预选高亮，disabledIds 中的用户禁选 */
async function open(selectedIds: number[] = [], disabledIds: number[] = []) {
  preSelectedIds.value = selectedIds || []
  preDisabledIds.value = disabledIds || []
  selectedRows.value = []
  selectedRadioId.value = undefined
  queryParams.value.pageNo = 1
  queryParams.value.keyword = undefined
  queryParams.value.postId = undefined
  queryParams.value.status = undefined
  queryParams.value.deptId = props.deptId
  Object.keys(advancedConditions).forEach((key) => delete advancedConditions[key])
  visible.value = true
  await nextTick()
  tableRef.value?.clearSelection()
  if (!deptTree.value.length) {
    deptTree.value = handleTree(await DeptApi.getSimpleDeptList())
  }
  if (!postOptions.value.length) {
    postOptions.value = (await PostApi.getSimplePostList()).map((post: any) => ({
      label: post.name,
      value: post.id
    }))
  }
  await getList()
}

async function getList() {
  loading.value = true
  try {
    // 关键字走 keyword 参数（模糊匹配账号或姓名）；高级条件逐字段映射（{op,value} 取值参与查询）
    // postId 为用户菜单 UserPageReqVO 待支持项（gap-role-user-post-filter），先透传不报错
    const adv = advancedConditions
    const data = await UserApi.getUserPage({
      ...queryParams.value,
      nickname: (adv.nickname?.value as string) || undefined,
      mobile: (adv.mobile?.value as string) || undefined,
      postId: adv.postId?.value ?? queryParams.value.postId,
      status: adv.status?.value ?? queryParams.value.status
    } as any)
    list.value = data.list
    total.value = data.total
    await nextTick()
    if (props.multiple) {
      list.value.forEach((row) => {
        if (preSelectedIds.value.includes(row.id)) {
          tableRef.value?.toggleRowSelection(row, true)
        }
      })
    }
  } finally {
    loading.value = false
  }
}

function handleQuery() {
  queryParams.value.pageNo = 1
  getList()
}

const handleKeyword = (value: string) => {
  queryParams.value.keyword = value || undefined
  handleQuery()
}

function resetQuery() {
  queryParams.value.pageNo = 1
  queryParams.value.keyword = undefined
  queryParams.value.postId = undefined
  queryParams.value.status = undefined
  queryParams.value.deptId = undefined
  Object.keys(advancedConditions).forEach((key) => delete advancedConditions[key])
  deptTreeRef.value?.setCurrentKey(undefined)
  handleQuery()
}

// 抽屉只发非空条件（结构 { key: { op, value } }），整体替换生效条件；未出现的字段复位
const onAdvancedSearch = (values: Record<string, any>) => {
  Object.keys(advancedConditions).forEach((key) => delete advancedConditions[key])
  Object.assign(advancedConditions, values)
  handleQuery()
}

function handleDeptNodeClick(node: DeptApi.DeptVO) {
  queryParams.value.deptId = node.id
  handleQuery()
}

function handleSelectionChange(rows: PickerUser[]) {
  if (props.multiple) selectedRows.value = rows
}

function handleRadioChange(row: PickerUser) {
  selectedRadioId.value = row.id
}

/** 清空全部已选（含跨页保留的勾选） */
function clearSelected() {
  tableRef.value?.clearSelection()
  selectedRows.value = []
}

function isSelectable(row: PickerUser) {
  return !preDisabledIds.value.includes(row.id)
}

function confirm() {
  if (props.multiple) {
    if (!selectedRows.value.length) {
      message.warning('请先勾选用户')
      return
    }
    emit('selected', [...selectedRows.value])
  } else {
    const row = list.value.find((item) => item.id === selectedRadioId.value)
    if (!row) {
      message.warning('请先选择用户')
      return
    }
    emit('selected', [row])
  }
  visible.value = false
}

defineExpose({ open })
</script>

<template>
  <TnDrawer
    v-model="visible"
    :title="title"
    size="960px"
  >
    <div class="tn-user-picker">
      <div class="tn-user-picker__side">
        <div class="tn-user-picker__side-title">部门</div>
        <ElTree
          ref="deptTreeRef"
          :data="deptTree"
          :props="{ label: 'name', children: 'children' }"
          node-key="id"
          highlight-current
          default-expand-all
          :expand-on-click-node="false"
          @node-click="handleDeptNodeClick"
        />
      </div>
      <div class="tn-user-picker__main">
        <div class="tn-user-picker__filters">
          <TnSearch
            keyword-hint="支持账号、姓名模糊搜索"
            :conditions="activeConditions"
            @search="handleKeyword"
            @advanced="advancedVisible = true"
            @reset="resetQuery"
            @remove-condition="removeCondition"
          />
        </div>
        <div v-if="multiple" class="tn-user-picker__meta">
          <span>已选 <b>{{ selectedRows.length }}</b> 个 · 当前筛选 {{ total }} 个</span>
          <TnButton variant="text" size="small" :disabled="!selectedRows.length" @click="clearSelected">
            清空已选
          </TnButton>
        </div>
        <ElTable
          ref="tableRef"
          v-loading="loading"
          :data="list"
          row-key="id"
          max-height="380px"
          @selection-change="handleSelectionChange"
        >
          <ElTableColumn
            v-if="multiple"
            type="selection"
            width="50"
            align="center"
            reserve-selection
            :selectable="isSelectable"
          />
          <ElTableColumn v-else width="50" align="center">
            <template #default="{ row }">
              <ElRadio
                v-model="selectedRadioId"
                :value="row.id"
                :disabled="preDisabledIds.includes(row.id)"
                @change="handleRadioChange(row as PickerUser)"
              />
            </template>
          </ElTableColumn>
          <ElTableColumn label="账号" prop="username" min-width="140" />
          <ElTableColumn label="姓名" prop="nickname" min-width="140" />
          <ElTableColumn label="部门" prop="deptName" min-width="160" />
          <ElTableColumn label="状态" prop="status" width="90">
            <template #default="{ row }">
              <span>{{ row.status === 0 ? '启用' : '停用' }}</span>
            </template>
          </ElTableColumn>
        </ElTable>
        <TnPagination
          v-model:page="queryParams.pageNo"
          v-model:page-size="queryParams.pageSize"
          :total="total"
          @change="getList"
        />
      </div>
    </div>

    <!-- 高级搜索：登记件 TnQueryDrawer 的操作符模式，一字段一行；姓名/手机号文本、岗位/状态枚举 -->
    <TnQueryDrawer
      :model-value="advancedVisible"
      title="高级搜索"
      :size="560"
      :column-count="1"
      :fields="advFields"
      :conditions="advancedConditions"
      tip="一字段一行、不可增删；留空的条件不参与查询"
      @update:model-value="advancedVisible = $event"
      @search="onAdvancedSearch"
      @reset="resetQuery"
    />
    <template #footer>
      <div class="tn-user-picker__foot">
        <TnButton variant="primary" @click="confirm">确认</TnButton>
        <TnButton @click="visible = false">取消</TnButton>
      </div>
    </template>
  </TnDrawer>
</template>

<style scoped lang="scss">
.tn-user-picker {
  display: flex;
  gap: 16px;
  min-height: 420px;

  &__side {
    width: 200px;
    flex-shrink: 0;
    border-right: 1px solid var(--tn-200);
    padding-right: 12px;
  }

  &__side-title {
    margin-bottom: 8px;
    color: var(--tn-600);
    font-size: var(--tn-fs-ctl, 13px);
  }

  &__main {
    flex: 1;
    min-width: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  &__filters {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    align-items: center;
  }

  &__meta {
    display: flex;
    align-items: center;
    justify-content: space-between;
    color: var(--tn-600);
    font-size: var(--tn-fs-ctl, 13px);

    b {
      color: var(--tn-primary);
    }
  }

  &__foot {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
  }
}
</style>
