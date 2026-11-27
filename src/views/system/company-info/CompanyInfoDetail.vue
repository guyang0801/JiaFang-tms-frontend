<script lang="ts" setup>
// 企业详情抽屉（只读）：上部主体信息，下部「操作记录」tab
import { computed, ref } from 'vue'
import { TnDetailDrawer } from '@/components/TnDetailDrawer'
import { TnUpload } from '@/components/TnUpload'
import type { TnDetailTab } from '@/components/TnDetailDrawer'
import { formatDate } from '@/utils/formatTime'
import * as CompanyInfoApi from '@/api/system/company-info'

defineOptions({ name: 'SystemCompanyInfoDetail' })

const visible = ref(false)
const activeTab = ref('logs')
const view = ref<any>({})

const applyView = (d: any) => {
  view.value = {
    name: d.name,
    code: d.code,
    shortName: d.shortName,
    creditCode: d.creditCode,
    legalPerson: d.legalPerson,
    areaId: d.areaId,
    address: d.address,
    contactName: d.contactName,
    contactPhone: d.contactPhone,
    contactEmail: d.contactEmail,
    logoUrl: d.logoUrl,
    licenseUrl: d.licenseUrl,
    introduction: d.introduction,
    remark: d.remark,
    updateTime: d.updateTime ? formatDate(d.updateTime, 'YYYY-MM-DD HH:mm') : '-',
    updaterName: d.updaterName || '-'
  }
}

const open = (row: any) => {
  applyView(row)
  activeTab.value = 'logs'
  visible.value = true
  // 详情取最新档案（契约 GET /system/company-info/get 真实消费）
  CompanyInfoApi.getCompanyInfo(row.id)
    .then((d: any) => d && applyView(d))
    .catch(() => {})
}
defineExpose({ open })

const tabs: TnDetailTab[] = [{ name: 'logs', label: '操作记录' }]

const mainFields = [
  { key: 'code', label: '企业编码' },
  { key: 'shortName', label: '企业简称' },
  { key: 'creditCode', label: '统一社会信用代码' },
  { key: 'legalPerson', label: '法定代表人' },
  { key: 'contactName', label: '联系人' },
  { key: 'contactPhone', label: '联系电话' },
  { key: 'contactEmail', label: '联系邮箱' },
  { key: 'address', label: '详细地址' },
  { key: 'updateTime', label: '更新时间' },
  { key: 'updaterName', label: '更新人' }
]
</script>

<template>
  <TnDetailDrawer
    :model-value="visible"
    title="企业详情"
    size="720px"
    :name="view.name"
    :tabs="tabs"
    :active-tab="activeTab"
    @update:active-tab="activeTab = $event"
    @update:modelValue="visible = $event"
  >
    <template #main>
      <div class="detail-section">
        <div class="detail-main-title">主体信息</div>
        <div class="detail-grid">
          <div v-for="f in mainFields" :key="f.key" class="detail-item">
            <span class="detail-label">{{ f.label }}</span>
            <span class="detail-value">{{ view[f.key] || '-' }}</span>
          </div>
          <div class="detail-item detail-item--full">
            <span class="detail-label">企业简介</span>
            <span class="detail-value detail-pre">{{ view.introduction || '-' }}</span>
          </div>
          <div class="detail-item detail-item--full">
            <span class="detail-label">备注</span>
            <span class="detail-value">{{ view.remark || '-' }}</span>
          </div>
          <div class="detail-item detail-item--full">
            <span class="detail-label">企业 logo</span>
            <TnUpload v-if="view.logoUrl" :model-value="view.logoUrl" :limit="1" disabled :is-show-tip="false" />
            <span v-else class="detail-value">-</span>
          </div>
          <div class="detail-item detail-item--full">
            <span class="detail-label">营业执照</span>
            <TnUpload v-if="view.licenseUrl" :model-value="view.licenseUrl" :limit="1" disabled :is-show-tip="false" />
            <span v-else class="detail-value">-</span>
          </div>
        </div>
      </div>
    </template>

    <template #tab-logs>
      <ul class="detail-timeline">
        <li class="timeline-item">
          <span class="timeline-dot timeline-dot--primary"></span>
          <div>
            <div class="timeline-title">最近更新</div>
            <div class="timeline-desc">{{ view.updateTime || '-' }} · {{ view.updaterName }}</div>
          </div>
        </li>
      </ul>
      <p class="detail-empty">完整修改记录将在接入审计日志后展示。</p>
    </template>
  </TnDetailDrawer>
</template>

<style scoped lang="scss">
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

.detail-pre {
  white-space: pre-wrap;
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
