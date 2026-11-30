<script lang="ts" setup>
// 单据编号规则详情抽屉（只读）：上部规则信息 + 编号格式说明，下部仅「操作记录」tab
import { computed, ref } from 'vue'
import { TnDetailDrawer } from '@/components/TnDetailDrawer'
import type { TnDetailTab } from '@/components/TnDetailDrawer'
import { formatDate } from '@/utils/formatTime'
import { commonStatusMetaOf } from '@/constants/commonStatus'

defineOptions({ name: 'SystemNoRuleDetail' })

const visible = ref(false)
const activeTab = ref('logs')
const view = ref<any>({})

const open = (row: any) => {
  view.value = {
    code: row.code,
    name: row.name,
    ruleType: Number(row.ruleType === 'ENTITY') ? '实体编码' : '单据编号',
    includeCompany: Number(row.includeCompany) === 1 ? '含公司段' : '不含',
    prefix: row.prefix,
    dateFormat: row.dateFormat,
    separator: row.separator === '-' ? '-' : '无',
    serialDigits: row.serialDigits,
    serialNext: row.serialNext,
    status: row.status,
    remark: row.remark,
    createTime: row.createTime ? formatDate(row.createTime, 'YYYY-MM-DD HH:mm') : '-',
    creatorName: row.creatorName || '-'
  }
  activeTab.value = 'logs'
  visible.value = true
}
defineExpose({ open })

const statusMeta = computed(() => commonStatusMetaOf(view.value.status))
const tabs: TnDetailTab[] = [{ name: 'logs', label: '操作记录' }]

const mainFields = [
  { key: 'code', label: '单据类型编码' },
  { key: 'ruleType', label: '规则类型' },
  { key: 'includeCompany', label: '含公司段' },
  { key: 'prefix', label: '编号前缀' },
  { key: 'dateFormat', label: '日期格式' },
  { key: 'separator', label: '分隔符' },
  { key: 'serialDigits', label: '流水位数' },
  { key: 'serialNext', label: '当前流水' },
  { key: 'createTime', label: '创建时间' },
  { key: 'creatorName', label: '操作人' }
]

const sampleOf = computed(() => {
  const segs: string[] = []
  if (Number(view.value.includeCompany === '含公司段' ? 1 : 0) === 1) segs.push('JH')
  segs.push(String(view.value.prefix || 'DD'), String(view.value.dateFormat || 'yyyyMMdd'))
  const digits = Number(view.value.serialDigits || 4)
  segs.push(String(1).padStart(digits, '0'))
  const sep = view.value.separator === '-' ? '-' : ''
  return segs.join(sep)
})
</script>

<template>
  <TnDetailDrawer
    :model-value="visible"
    title="编号规则详情"
    size="720px"
    :name="view.name"
    :status-text="statusMeta.label"
    :status-tone="statusMeta.tone"
    :tabs="tabs"
    :active-tab="activeTab"
    @update:active-tab="activeTab = $event"
    @update:modelValue="visible = $event"
  >
    <template #main>
      <div class="detail-section">
        <div class="detail-main-title">规则信息</div>
        <div class="detail-grid">
          <div v-for="f in mainFields" :key="f.key" class="detail-item">
            <span class="detail-label">{{ f.label }}</span>
            <span class="detail-value">{{ view[f.key] ?? '-' }}</span>
          </div>
          <div class="detail-item detail-item--full">
            <span class="detail-label">编号格式示例</span>
            <span class="detail-value detail-value--sample">{{ sampleOf }}</span>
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
            <div class="timeline-title">规则创建</div>
            <div class="timeline-desc">{{ view.createTime || '-' }} · 由 {{ view.creatorName || '管理员' }} 创建</div>
          </div>
        </li>
      </ul>
      <p class="detail-empty">规则调整记录将在接入审计日志后展示；修改规则仅对新单生效。</p>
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

.detail-value--sample {
  color: var(--tn-primary);
  font-weight: 600;
  letter-spacing: 0.5px;
}
</style>
