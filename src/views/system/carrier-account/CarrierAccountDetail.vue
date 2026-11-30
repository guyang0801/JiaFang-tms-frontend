<script lang="ts" setup>
// 承运商账号详情抽屉（只读）：上部账号信息 + 授权有效期，下部「操作记录」（待接入审计日志）
// PRD §10：详情抽屉上部账号信息、下部仅操作记录；无真实审计时写「待接入」
import { computed, ref } from 'vue'
import { TnDetailDrawer } from '@/components/TnDetailDrawer'
import type { TnDetailTab } from '@/components/TnDetailDrawer'
import { TnStatusTag } from '@/components/TnStatusTag'
import { getCarrierAccount } from '@/api/system/carrier-account'
import { formatDate } from '@/utils/formatTime'

defineOptions({ name: 'SystemCarrierAccountDetail' })

// 角色选项由页面注入（S5 起走真接口 /system/role/simple-list）；
// normalizeRow 由列表页注入，详情与列表共用同一份 VO→契约字段归一实现
const props = withDefaults(
  defineProps<{
    roleOptions?: { label: string; value: number }[]
    normalizeRow?: (row: any) => any
  }>(),
  { roleOptions: () => [], normalizeRow: undefined }
)

const roleOptionList = computed(() => props.roleOptions || [])

const visible = ref(false)
const activeTab = ref('logs')
const view = ref<any>({})

const fillView = (row: any) => {
  view.value = {
    username: row.username,
    nickname: row.nickname,
    mobile: row.mobile,
    carrier_name: row.carrier_name,
    role_ids: row.role_ids || [],
    status: row.status,
    expire_time: row.expire_time || '',
    lock_status: row.lock_status ?? 0,
    create_time: row.create_time ? formatDate(row.create_time, 'YYYY-MM-DD HH:mm') : '-',
    creator: row.creator || '-'
  }
}

// 按 id 取最新详情（契约 GET /get），归一后渲染；请求失败保持空态，不复用列表行冒充服务端数据
const open = async (id: number | string) => {
  view.value = {}
  activeTab.value = 'logs'
  visible.value = true
  try {
    const data: any = await getCarrierAccount(Number(id))
    if (!data) return
    fillView(props.normalizeRow ? props.normalizeRow(data) : data)
  } catch {
    // 请求层已统一提示，抽屉保留空态
  }
}
defineExpose({ open })

const statusMeta = computed(() =>
  Number(view.value.status) === 0 ? { label: '启用', tone: 'success' } : { label: '停用', tone: 'info' }
)
const lockMeta = computed(() =>
  Number(view.value.lock_status) === 1
    ? { label: '已锁定', tone: 'warning' }
    : { label: '正常', tone: 'success' }
)

const roleLabels = (values: any[]) =>
  (values || []).map((v) => roleOptionList.value.find((o) => o.value === v)?.label || v).join('、') || '-'

const tabs: TnDetailTab[] = [{ name: 'logs', label: '操作记录' }]

const mainFields = [
  { key: 'username', label: '账号' },
  { key: 'nickname', label: '姓名' },
  { key: 'mobile', label: '手机号' },
  { key: 'carrier_name', label: '承运商名称' }
]

const authFields = [
  { key: 'role_ids', label: '角色' },
  { key: 'expire_time', label: '到期日' }
]
</script>

<template>
  <TnDetailDrawer
    :model-value="visible"
    title="承运商账号详情"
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
          <div class="detail-item">
            <span class="detail-label">创建时间</span>
            <span class="detail-value">{{ view.create_time }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">操作人</span>
            <span class="detail-value">{{ view.creator }}</span>
          </div>
        </div>
      </div>

      <div class="detail-section">
        <div class="detail-main-title">授权与有效期</div>
        <div class="detail-grid">
          <div v-for="f in authFields" :key="f.key" class="detail-item">
            <span class="detail-label">{{ f.label }}</span>
            <span class="detail-value">
              {{ f.key === 'role_ids' ? roleLabels(view.role_ids) : view[f.key] || '长期' }}
            </span>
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
            <div class="timeline-desc">{{ view.create_time }} · 初始密码沿用全局配置，首登后自行改密</div>
          </div>
        </li>
      </ul>
      <p class="detail-empty">操作记录待接入：启停、重置密码、编辑与到期回收明细将在接入审计日志后展示。</p>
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
