<script lang="ts" setup>
// 角色成员批量配置抽屉（PRD §6 卡片6：上半已挂用户列表可单个移除，下半批量添加；Q-R04/Q-R07 裁决）
// 批量添加复用登记件 TnUserPicker（账号/姓名搜索+岗位筛选+部门树+表头全选/清空）；
// 追加式不覆盖：assignUsersToRole 对每个用户取现有 roleIds 并集后重设，保留原有角色
import { computed, reactive, ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnCheckbox } from '@/components/TnCheckbox'
import { TnDialog } from '@/components/TnDialog'
import { TnDrawer } from '@/components/TnDrawer'
import { TnPagination } from '@/components/TnPagination'
import { TnSearch } from '@/components/TnSearch'
import { TnStatusTag } from '@/components/TnStatusTag'
import { TnUserPicker } from '@/components/TnUserPicker'
import * as RoleApi from '@/api/system/role'
import { useConfirm } from '@/hooks/web/useConfirm'

defineOptions({ name: 'SystemRoleMembersDrawer' })

const message = useMessage()
const emit = defineEmits(['success'])

const visible = ref(false)
const loading = ref(false)
const role = ref<{ id?: number; name?: string }>({})
const members = ref<any[]>([])
const total = ref(0)
const pager = reactive({ pageNo: 1, pageSize: 10 })
const keyword = ref('')
const selectedIds = ref<number[]>([])

/* ---------- 批量移除：表头复选框 + 行复选框，按当前页计算勾选态（Q-R04 批量语义） ---------- */
const allSelected = computed(
  () => members.value.length > 0 && members.value.every((user) => selectedIds.value.includes(user.id))
)
const isIndeterminate = computed(() => selectedIds.value.length > 0 && !allSelected.value)

const toggleAll = (checked: boolean) => {
  const pageIds = members.value.map((user) => user.id)
  selectedIds.value = checked
    ? [...new Set([...selectedIds.value, ...pageIds])]
    : selectedIds.value.filter((id) => !pageIds.includes(id))
}

const toggleRow = (id: number, checked: boolean) => {
  selectedIds.value = checked
    ? [...new Set([...selectedIds.value, id])]
    : selectedIds.value.filter((existing) => existing !== id)
}

/* ---------- 二次确认（移除成员/批量添加）：状态机 useConfirm，弹窗 TnDialog ---------- */
const { confirmState, confirmLoading, askConfirm, closeConfirm, runConfirm } = useConfirm()

// 演示成员数据只进 src/mock/role.ts（CL4：页面层禁 import mock，mock 经 main.ts 装载由适配器拦截 user-page）

const loadMembers = async () => {
  if (!role.value.id) return
  loading.value = true
  try {
    const data: any = await RoleApi.getRoleUserPage({
      roleId: role.value.id,
      pageNo: pager.pageNo,
      pageSize: pager.pageSize,
      keyword: keyword.value || undefined
    })
    members.value = data.list || []
    total.value = data.total || 0
  } catch {
    // 接口未就绪且 mock 未装载：回退空态（演示数据只在 src/mock/role.ts）
    members.value = []
    total.value = 0
  } finally {
    loading.value = false
  }
}

const handleKeyword = (value: string) => {
  keyword.value = value
  pager.pageNo = 1
  loadMembers()
}

const resetSearch = () => {
  keyword.value = ''
  pager.pageNo = 1
  loadMembers()
}

const onPageChange = (page: number) => {
  pager.pageNo = page
  loadMembers()
}

const onSizeChange = (size: number) => {
  pager.pageSize = size
  pager.pageNo = 1
  loadMembers()
}

/** 打开抽屉 */
const open = (row: any) => {
  role.value = { id: row.id, name: row.name }
  keyword.value = ''
  selectedIds.value = []
  pager.pageNo = 1
  visible.value = true
  loadMembers()
}
defineExpose({ open })

/* ---------- 移除单个成员：只解绑「该用户 ↔ 当前角色」 ---------- */
const askRemove = (row: any) => {
  askConfirm(
    '移除成员',
    `仅解除「${row.nickname || row.username} ↔ 当前角色」的绑定，不影响该用户的其他角色。`,
    async () => {
      await RoleApi.removeRoleUser(role.value.id!, row.id)
      selectedIds.value = selectedIds.value.filter((id) => id !== row.id)
      message.success('成员已移除')
      await loadMembers()
      emit('success')
    }
  )
}

/* ---------- 批量移除：二次确认写明影响 N 个账号，只解绑当前角色 ---------- */
const askRemoveBatch = () => {
  if (!selectedIds.value.length) {
    message.warning('请先勾选要移除的成员')
    return
  }
  const ids = [...selectedIds.value]
  askConfirm(
    '批量移除成员',
    `将解除选中的 ${ids.length} 个账号与角色「${role.value.name}」的绑定：不影响其其他角色，二次确认后写审计。`,
    async () => {
      await RoleApi.removeRoleUsers(role.value.id!, ids)
      message.success(`已移除 ${ids.length} 个成员`)
      selectedIds.value = []
      await loadMembers()
      emit('success')
    }
  )
}

/* ---------- 批量添加：TnUserPicker 选择 → 二次确认写明影响 N 个账号 → 追加式绑定 ---------- */
const userPickerRef = ref()
const pickedRows = ref<any[]>([])

const openPicker = () => {
  // 已挂成员传 disabledIds：当前页已在该角色的用户禁选，避免重复绑定
  userPickerRef.value?.open(
    [],
    members.value.map((row) => row.id)
  )
}

const onPicked = (rows: any[]) => {
  if (!rows?.length) return
  pickedRows.value = rows
  askConfirm(
    '批量添加成员',
    `将把选中的 ${rows.length} 个账号加入角色「${role.value.name}」：追加式不覆盖，每个用户原有角色全部保留；二次确认后写审计。`,
    async () => {
      await RoleApi.assignUsersToRole({
        roleId: role.value.id!,
        userIds: rows.map((row) => row.id)
      })
      message.success(`已为 ${rows.length} 个账号添加角色「${role.value.name}」`)
      await loadMembers()
      emit('success')
    }
  )
}
</script>

<template>
  <TnDrawer
    :model-value="visible"
    title="角色成员"
    size="720px"
    @update:modelValue="visible = $event"
  >
    <div class="members-body">
      <!-- 上半：已挂用户列表（分页搜索，可单个移除） -->
      <section class="members-card" data-token="userIds">
        <div class="members-card-head">
          <span class="members-title">
            已挂成员
            <span class="members-sub">共 <b>{{ total }}</b> 人</span>
          </span>
          <TnButton
            variant="danger"
            size="small"
            :disabled="!selectedIds.length"
            @click="askRemoveBatch"
          >
            批量移除<span v-if="selectedIds.length">（{{ selectedIds.length }}）</span>
          </TnButton>
        </div>
        <div class="members-searchbar">
          <TnSearch
            keyword-hint="搜索账号 / 姓名"
            :show-advanced="false"
            @search="handleKeyword"
            @reset="resetSearch"
          />
        </div>

        <table v-if="members.length" class="member-table">
          <thead>
            <tr>
              <th class="check-col">
                <TnCheckbox
                  :model-value="allSelected"
                  :indeterminate="isIndeterminate"
                  @update:model-value="toggleAll"
                />
              </th>
              <th>账号</th>
              <th>姓名</th>
              <th>部门</th>
              <th>状态</th>
              <th class="ops-col">操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="user in members" :key="user.id">
              <td class="check-col">
                <TnCheckbox
                  :model-value="selectedIds.includes(user.id)"
                  @update:model-value="toggleRow(user.id, $event)"
                />
              </td>
              <td>{{ user.username }}</td>
              <td>{{ user.nickname }}</td>
              <td>{{ user.deptName || '-' }}</td>
              <td>
                <TnStatusTag :tone="user.status === 0 ? 'success' : 'danger'" :text="user.status === 0 ? '启用' : '停用'" />
              </td>
              <td class="ops-col">
                <TnButton variant="text-danger" size="small" @click="askRemove(user)">移除</TnButton>
              </td>
            </tr>
          </tbody>
        </table>
        <p v-else class="members-empty">该角色暂无挂靠成员，可通过下方「批量添加用户」按角色批量配置。</p>

        <div class="members-pager">
          <TnPagination
            :total="total"
            :page="pager.pageNo"
            :page-size="pager.pageSize"
            @update:page="onPageChange"
            @update:pageSize="onSizeChange"
          />
        </div>
      </section>

      <!-- 下半：批量添加（追加式不覆盖） -->
      <section class="members-card">
        <div class="members-card-head">
          <span class="members-title">批量添加用户</span>
          <TnButton variant="soft" icon="ep:plus" @click="openPicker">选择用户</TnButton>
        </div>
        <p class="members-tip">
          选择器为组合搜索（关键字模糊匹配账号/姓名 + 高级搜索：姓名、手机号、岗位、状态），支持部门树与表头全选/清空（全选只作用当前筛选结果）；绑定走追加式，不覆盖用户原有角色，内置角色只读不提供批量添加。
        </p>
      </section>
    </div>

    <!-- 批量选择器：登记件 TnUserPicker -->
    <TnUserPicker ref="userPickerRef" title="批量添加成员" multiple @selected="onPicked" />

    <!-- 二次确认弹窗 -->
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
  </TnDrawer>
</template>

<style scoped lang="scss">
.members-body {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.members-card {
  padding: 12px 14px;
  border: 1px solid var(--tn-200);
  border-radius: var(--tn-radius-lg);
  background: var(--tn-0);
}

.members-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 10px;
}

.members-title {
  color: var(--tn-900);
  font-size: var(--fs-body);
  font-weight: 600;
}

.members-sub {
  color: var(--tn-600);
  font-size: var(--fs-mini);
  font-weight: 400;

  b {
    color: var(--tn-primary);
    font-weight: 600;
  }
}

.members-searchbar {
  margin-bottom: 10px;
}

.member-table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--fs-aux);

  th,
  td {
    padding: 7px 10px;
    border-bottom: 1px solid var(--tn-200);
    color: var(--tn-800);
    text-align: left;
    white-space: nowrap;
  }

  th {
    background: var(--tn-050);
    color: var(--tn-600);
    font-weight: 500;
  }

  .check-col {
    width: 44px;
    text-align: center;
  }

  .ops-col {
    text-align: right;
  }
}

.members-empty {
  padding: 16px 0;
  color: var(--tn-600);
  font-size: var(--fs-aux);
}

.members-pager {
  display: flex;
  justify-content: flex-end;
  margin-top: 10px;
}

.members-tip {
  margin: 0;
  color: var(--tn-600);
  font-size: var(--fs-aux);
  line-height: 1.8;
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
</style>
