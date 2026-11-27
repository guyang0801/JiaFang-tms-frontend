<script lang="ts" setup>
// 用户详情抽屉（只读）：上部账号信息 + 归属授权，下部「操作记录」tab
import { computed, ref } from 'vue'
import { TnDetailDrawer } from '@/components/TnDetailDrawer'
import type { TnDetailTab } from '@/components/TnDetailDrawer'
import { TnStatusTag } from '@/components/TnStatusTag'
import { formatDate } from '@/utils/formatTime'

defineOptions({ name: 'SystemUserDetailTn' })

// 组织/岗位/角色选项由页面注入（S5 接真实精简接口），本菜单不静态写死
const props = withDefaults(
  defineProps<{
    deptOptions?: { label: string; value: number }[]
    postOptions?: { label: string; value: number }[]
    roleOptions?: { label: string; value: number }[]
  }>(),
  { deptOptions: () => [], postOptions: () => [], roleOptions: () => [] }
)

const deptOptionList = computed(() => props.deptOptions || [])
const postOptionList = computed(() => props.postOptions || [])
const roleOptionList = computed(() => props.roleOptions || [])

const visible = ref(false)
const activeTab = ref('logs')
const view = ref<any>({})

const open = (row: any) => {
  view.value = {
    username: row.username,
    nickname: row.nickname,
    mobile: row.mobile,
    email: row.email,
    dept_id: row.dept_id,
    post_ids: row.post_ids || [],
    role_ids: row.role_ids || [],
    status: row.status,
    expire_time: row.expire_time || '2099-12-31',
    account_type: row.account_type ?? 1,
    lock_status: row.lock_status ?? 0,
    create_time: row.create_time ? formatDate(row.create_time, 'YYYY-MM-DD HH:mm') : '-'
  }
  activeTab.value = 'logs'
  visible.value = true
}
defineExpose({ open })

const statusMeta = computed(() =>
  Number(view.value.status) === 0 ? { label: '启用', tone: 'success' } : { label: '停用', tone: 'info' }
)
const accountMeta = computed(() =>
  Number(view.value.account_type) === 1 ? { label: '内部账号', tone: 'neutral' } : { label: '承运商账号', tone: 'warning' }
)
const lockMeta = computed(() =>
  Number(view.value.lock_status) === 1
    ? { label: '已锁定', tone: 'warning' }
    : { label: '正常', tone: 'success' }
)

const deptLabel = (value: any) => deptOptionList.value.find((o) => o.value === value)?.label || '-'
const postLabels = (values: any[]) =>
  (values || []).map((v) => postOptionList.value.find((o) => o.value === v)?.label || v).join('、') || '-'
const roleLabels = (values: any[]) =>
  (values || []).map((v) => roleOptionList.value.find((o) => o.value === v)?.label || v).join('、') || '-'

const tabs: TnDetailTab[] = [{ name: 'logs', label: '操作记录' }]

const mainFields = [
  { key: 'username', label: '账号' },
  { key: 'nickname', label: '姓名' },
  { key: 'mobile', label: '手机号' },
  { key: 'email', label: '邮箱' }
]

const authFields = [
  { key: 'dept_id', label: '所属组织' },
  { key: 'post_ids', label: '岗位' },
  { key: 'role_ids', label: '角色' },
  { key: 'expire_time', label: '到期日' }
]
</script>

<template>
  <TnDetailDrawer
    :model-value="visible"
    title="账号详情"
    size="720px"
    :name="view.nickname"
    :status-text="statusMeta.label"
    :status-tone="statusMeta.tone"
    :tabs="tabs"
    :active-tab="activeTab"
    @update:active-tab="activeTab = $event"
    @update:modelValue="visible = $event"
  >
    <template #meta>
      <TnStatusTag plain tone="neutral" :text="accountMeta.label" />
      <TnStatusTag plain :tone="lockMeta.tone" :text="lockMeta.label" />
    </template>

    <template #main>
      <div class="detail-section">
        <div class="detail-main-title">账号信息</div>
        <div class="detail-grid">
          <div v-for="f in mainFields" :key="f.key" class="detail-item">
            <span class="detail-label">{{ f.label }}</span>
            <span class="detail-value">{{ view[f.key] || '-' }}</span>
          </div>
        </div>
      </div>

      <div class="detail-section">
        <div class="detail-main-title">归属与授权</div>
        <div class="detail-grid">
          <div class="detail-item">
            <span class="detail-label">所属组织</span>
            <span class="detail-value">{{ deptLabel(view.dept_id) }}</span>
          </div>
          <div v-for="f in authFields.filter((item) => item.key !== 'dept_id')" :key="f.key" class="detail-item">
            <span class="detail-label">{{ f.label }}</span>
            <span class="detail-value">
              {{
                f.key === 'post_ids'
                  ? postLabels(view.post_ids)
                  : f.key === 'role_ids'
                    ? roleLabels(view.role_ids)
                    : view[f.key] || '-'
              }}
            </span>
          </div>
          <div class="detail-item">
            <span class="detail-label">创建时间</span>
            <span class="detail-value">{{ view.create_time }}</span>
          </div>
        </div>
      </div>
    </template>

    <template #tab-logs>
      <ul class="detail-timeline">
        <li class="timeline-item">
          <span class="timeline-dot timeline-dot--primary"></span>
          <div>
            <div class="timeline-title">账号创建</div>
            <div class="timeline-desc">{{ view.create_time }} · 初始密码沿用全局配置，用户首登后自行改密</div>
          </div>
        </li>
      </ul>
      <p class="detail-empty">状态变更、启停与角色调整记录将在接入审计日志后展示。</p>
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
