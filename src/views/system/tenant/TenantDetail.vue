<script lang="ts" setup>
// 租户详情抽屉（只读）：上部租户信息 + 租户配置，下部仅「操作记录」tab
import { computed, ref } from 'vue'
import { TnDetailDrawer } from '@/components/TnDetailDrawer'
import type { TnDetailTab } from '@/components/TnDetailDrawer'
import { TnStatusTag } from '@/components/TnStatusTag'
import { formatDate } from '@/utils/formatTime'
import { packageNameOf, statusMetaOf } from './tenant-options'

defineOptions({ name: 'SystemTenantDetail' })

const visible = ref(false)
const activeTab = ref('logs')
const view = ref<any>({})

const open = (row: any) => {
  view.value = {
    tenantCode: row.code,
    name: row.name,
    contactName: row.contactName,
    contactMobile: row.contactMobile,
    packageId: row.packageId,
    accountCount: row.accountCount,
    // 后端时间字段为毫秒时间戳，展示前归一，避免出现大串数字
    expireTime: row.expireTime ? formatDate(row.expireTime, 'YYYY-MM-DD') : '长期',
    remark: row.remark,
    status: row.status,
    createTime: row.createTime ? formatDate(row.createTime, 'YYYY-MM-DD HH:mm') : '-',
    platform: Number(row.id) === 1
  }
  activeTab.value = 'logs'
  visible.value = true
}
defineExpose({ open })

const statusMeta = computed(() => statusMetaOf(view.value.status))
const packageName = computed(() => packageNameOf(view.value.packageId))
const tabs: TnDetailTab[] = [{ name: 'logs', label: '操作记录' }]

const mainFields = [
  { key: 'tenantCode', label: '租户编码' },
  { key: 'name', label: '租户名称' },
  { key: 'contactName', label: '联系人' },
  { key: 'contactMobile', label: '联系手机' }
]

const configFields = [
  { key: 'packageName', label: '租户套餐' },
  { key: 'accountCount', label: '账号额度' },
  { key: 'expireTime', label: '过期时间' },
  { key: 'createTime', label: '创建时间' }
]
</script>

<template>
  <TnDetailDrawer
    :model-value="visible"
    title="租户详情"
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
      <TnStatusTag v-if="view.platform" plain tone="neutral" text="平台租户" />
    </template>

    <template #main>
      <div class="detail-section">
        <div class="detail-main-title">租户信息</div>
        <div class="detail-grid">
          <div v-for="f in mainFields" :key="f.key" class="detail-item">
            <span class="detail-label">{{ f.label }}</span>
            <span class="detail-value">{{ view[f.key] || '-' }}</span>
          </div>
        </div>
      </div>

      <div class="detail-section">
        <div class="detail-main-title">租户配置</div>
        <div class="detail-grid">
          <div v-for="f in configFields" :key="f.key" class="detail-item">
            <span class="detail-label">{{ f.label }}</span>
            <span class="detail-value">
              {{ f.key === 'packageName' ? packageName : view[f.key] || '-' }}
            </span>
          </div>
          <div class="detail-item detail-item--full">
            <span class="detail-label">备注</span>
            <span class="detail-value">{{ view.remark || '-' }}</span>
          </div>
        </div>
      </div>
    </template>

    <template #tab-logs>
      <ul class="detail-timeline">
        <li class="timeline-item">
          <span class="timeline-dot timeline-dot--primary"></span>
          <div>
            <div class="timeline-title">租户创建</div>
            <div class="timeline-desc">{{ view.createTime || '-' }} · 由集团管理员开通</div>
          </div>
        </li>
      </ul>
      <p class="detail-empty">状态变更与资料修改记录将在接入审计日志后展示。</p>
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
