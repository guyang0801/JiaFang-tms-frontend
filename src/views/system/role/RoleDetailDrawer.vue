<script lang="ts" setup>
// 角色详情只读抽屉（PRD §6 卡片5：lg 档，上方固定基本信息 + 下部四页签；V1.4~V1.6 裁决）
// 页签顺序：功能权限 → 数据权限 → 成员（纯只读）→ 操作日志；默认功能权限
// 只读树复用登记件 TnPermissionTree（readonly 隐藏工具行并禁用勾选）；成员 tab 纯只读，增删回列表「成员」入口
import { computed, ref } from 'vue'
import { TnDetailDrawer } from '@/components/TnDetailDrawer'
import type { TnDetailTab } from '@/components/TnDetailDrawer'
import { TnStatusTag } from '@/components/TnStatusTag'
import { TnPermissionTree } from '@/components/TnPermissionTree'
import * as DeptApi from '@/api/system/dept'
import * as MenuApi from '@/api/system/menu'
import * as PermissionApi from '@/api/system/permission'
import * as RoleApi from '@/api/system/role'
import { handleTree } from '@/utils/tree'
import { formatDate } from '@/utils/formatTime'
import {
  DATA_SCOPE_ALL,
  DATA_SCOPE_DEPT_CUSTOM,
  dataScopeLabelOf,
  isBuiltinRole,
  roleTypeMetaOf,
  statusMetaOf,
  visibleMenusOf
} from './role-options'

defineOptions({ name: 'SystemRoleDetailDrawer' })

const visible = ref(false)
const loading = ref(false)
const activeTab = ref('permission')
const view = ref<any>({})
const menuTree = ref<any[]>([])
const deptTree = ref<any[]>([])
const menuIds = ref<number[]>([])
const deptIds = ref<number[]>([])
const members = ref<any[]>([])
const memberTotal = ref(0)

const tabs: TnDetailTab[] = [
  { name: 'permission', label: '功能权限' },
  { name: 'dataScope', label: '数据权限' },
  { name: 'members', label: '成员' },
  { name: 'logs', label: '操作日志' }
]

const statusMeta = computed(() => statusMetaOf(view.value.status))
const typeMeta = computed(() => roleTypeMetaOf(view.value.type))
const scopeLabel = computed(() => dataScopeLabelOf(view.value.dataScope))
const isCustomScope = computed(() => view.value.dataScope === DATA_SCOPE_DEPT_CUSTOM)

const open = async (row: any) => {
  visible.value = true
  loading.value = true
  activeTab.value = 'permission'
  view.value = {
    id: row.id,
    name: row.name,
    code: row.code,
    type: row.type,
    sort: row.sort,
    status: row.status,
    remark: row.remark,
    createTime: row.createTime ? formatDate(row.createTime, 'YYYY-MM-DD HH:mm') : '-',
    builtin: isBuiltinRole(row)
  }
  members.value = []
  memberTotal.value = 0
  menuIds.value = []
  deptIds.value = []
  try {
    // 详情取全量角色数据（含数据范围），菜单/部门树有缓存则复用
    const [role, roleMenuIds, menus, depts] = await Promise.all([
      RoleApi.getRole(row.id),
      PermissionApi.getRoleMenuList(row.id),
      menuTree.value.length ? Promise.resolve(menuTree.value) : MenuApi.getSimpleMenusList().then((list: any[]) => handleTree(visibleMenusOf(list))),
      deptTree.value.length ? Promise.resolve(deptTree.value) : DeptApi.getSimpleDeptList().then((list: any[]) => handleTree(list))
    ])
    menuTree.value = menus
    deptTree.value = depts
    menuIds.value = roleMenuIds
    deptIds.value = role.dataScopeDeptIds || []
    if (view.value.dataScope === undefined || view.value.dataScope === null) {
      view.value.dataScope = role.dataScope
    }
    const userPage: any = await RoleApi.getRoleUserPage({ roleId: row.id, pageNo: 1, pageSize: 100 })
    members.value = userPage.list || []
    memberTotal.value = userPage.total || 0
  } finally {
    loading.value = false
  }
}
defineExpose({ open })

const mainFields = [
  { key: 'name', label: '角色名称' },
  { key: 'code', label: '角色标识' },
  { key: 'sort', label: '显示顺序' }
]
</script>

<template>
  <TnDetailDrawer
    :model-value="visible"
    title="角色详情"
    size="720px"
    :name="view.name"
    :status-text="statusMeta.label"
    :status-tone="statusMeta.tone"
    :tabs="tabs"
    :active-tab="activeTab"
    @update:active-tab="activeTab = $event"
    @update:modelValue="visible = $event"
  >
    <template #meta>
      <TnStatusTag v-if="view.builtin" plain tone="neutral" text="内置" />
    </template>

    <template #main>
      <div class="detail-section">
        <div class="detail-main-title">基本信息</div>
        <div class="detail-grid">
          <div v-for="f in mainFields" :key="f.key" class="detail-item">
            <span class="detail-label">{{ f.label }}</span>
            <span class="detail-value">{{ view[f.key] ?? '-' }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">角色类型</span>
            <span class="detail-value">{{ typeMeta.label }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">状态</span>
            <span class="detail-value">{{ statusMeta.label }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">创建时间</span>
            <span class="detail-value">{{ view.createTime || '-' }}</span>
          </div>
          <div class="detail-item detail-item--full">
            <span class="detail-label">备注</span>
            <span class="detail-value">{{ view.remark || '-' }}</span>
          </div>
        </div>
      </div>
    </template>

    <template #tab-permission>
      <div v-loading="loading" class="readonly-tree">
        <TnPermissionTree :model-value="menuIds" :data="menuTree" readonly default-expand-all />
      </div>
      <p class="tab-tip">只读展示该角色已授权菜单与按钮；修改回列表「菜单权限」入口。</p>
    </template>

    <template #tab-dataScope>
      <div v-loading="loading" class="scope-view">
        <div class="scope-line">
          <span class="detail-label">数据范围</span>
          <span class="detail-value">{{ scopeLabel }}</span>
        </div>
        <template v-if="isCustomScope">
          <div class="readonly-tree">
            <TnPermissionTree
              :model-value="deptIds"
              :data="deptTree"
              readonly
              :show-toolbar="false"
              default-expand-all
            />
          </div>
        </template>
        <p v-else-if="view.dataScope === DATA_SCOPE_ALL" class="tab-tip">全部数据：租户内全部；集团角色配合切换租户查看明细。</p>
      </div>
      <p class="tab-tip">修改回列表「数据权限」入口。</p>
    </template>

    <template #tab-members>
      <div v-loading="loading" class="members-view">
        <div class="members-head">
          已挂成员 <b>{{ memberTotal }}</b> 人<span class="members-note">（纯只读；增删回列表「成员」入口）</span>
        </div>
        <table v-if="members.length" class="member-table">
          <thead>
            <tr>
              <th>账号</th>
              <th>姓名</th>
              <th>部门</th>
              <th>状态</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="user in members" :key="user.id">
              <td>{{ user.username }}</td>
              <td>{{ user.nickname }}</td>
              <td>{{ user.deptName || '-' }}</td>
              <td>
                <TnStatusTag :tone="user.status === 0 ? 'success' : 'danger'" :text="user.status === 0 ? '启用' : '停用'" />
              </td>
            </tr>
          </tbody>
        </table>
        <p v-else class="detail-empty">该角色暂无挂靠成员。</p>
      </div>
    </template>

    <template #tab-logs>
      <p class="detail-empty">
        操作日志待接入：审计接口联调后（S5）展示「动作 + 操作人 + 时间 + 变更说明」四要素；禁排假时间线（对齐租户菜单 D-T-02 口径）。
      </p>
    </template>
  </TnDetailDrawer>
</template>

<style scoped lang="scss">
.detail-section + .detail-section {
  padding-top: 14px;
  margin-top: 14px;
  border-top: 1px solid var(--tn-200);
}

.detail-main-title {
  margin-bottom: 12px;
  color: var(--tn-900);
  font-size: var(--fs-body);
  font-weight: 600;
}

.detail-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px 22px;
}

.detail-item {
  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
}

.detail-item--full {
  grid-column: 1 / -1;
}

.detail-label {
  color: var(--tn-600);
  font-size: var(--fs-mini);
}

.detail-value {
  color: var(--tn-800);
  font-size: var(--fs-body);
  line-height: 1.6;
  word-break: break-all;
}

.readonly-tree {
  max-height: 360px;
  padding: 8px 10px;
  overflow: auto;
  border: 1px solid var(--tn-200);
  border-radius: var(--tn-radius-md);
  background: var(--tn-050);
}

.tab-tip {
  margin: 10px 0 0;
  color: var(--tn-600);
  font-size: var(--fs-aux);
  line-height: 1.7;
}

.scope-view {
  .scope-line {
    display: flex;
    align-items: center;
    gap: 10px;
    margin-bottom: 12px;
  }
}

.members-view {
  .members-head {
    margin-bottom: 10px;
    color: var(--tn-800);
    font-size: var(--fs-body);
    font-weight: 500;

    b {
      color: var(--tn-primary);
    }
  }

  .members-note {
    color: var(--tn-600);
    font-size: var(--fs-aux);
    font-weight: 400;
  }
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
}

.detail-timeline {
  padding: 0;
  margin: 0;
  list-style: none;
}

.timeline-item {
  display: flex;
  gap: 10px;
  padding-bottom: 10px;
}

.timeline-dot {
  width: 8px;
  height: 8px;
  margin-top: 6px;
  border-radius: 50%;
  background: var(--tn-400);
  flex: none;
}

.timeline-dot--primary {
  background: var(--tn-primary);
}

.timeline-title {
  color: var(--tn-800);
  font-size: var(--fs-body);
}

.timeline-desc {
  margin-top: 2px;
  color: var(--tn-600);
  font-size: var(--fs-mini);
}

.detail-empty {
  margin: 2px 0 0;
  color: var(--tn-600);
  font-size: var(--fs-aux);
  line-height: 1.7;
}
</style>
