<script lang="ts" setup>
// 短信日志 · 详情抽屉（只读：发送快照 + 网关收发回执；就地 Tn 化为 TnDetailDrawer）
import { computed, ref } from 'vue'
import { TnDetailDrawer } from '@/components/TnDetailDrawer'
import type { TnDetailTab } from '@/components/TnDetailDrawer'
import { formatDate } from '@/utils/formatTime'

defineOptions({ name: 'SystemSmsLogDetail' })

const visible = ref(false)
const activeTab = ref('logs')
const view = ref<any>({})

const userTypeOptions = [
  { label: '管理员', value: 2 },
  { label: '会员', value: 1 }
]
const templateTypeOptions = [
  { label: '验证码', value: 1 },
  { label: '通知', value: 2 },
  { label: '营销', value: 3 }
]
const sendStatusOptions = [
  { label: '初始化', value: 0 },
  { label: '发送成功', value: 10 },
  { label: '发送失败', value: 20 },
  { label: '不发送', value: 30 }
]
const receiveStatusOptions = [
  { label: '等待结果', value: 0 },
  { label: '接收成功', value: 10 },
  { label: '接收失败', value: 20 }
]
const labelOf = (options: { label: string; value: number }[], value: any) =>
  options.find((o) => o.value === Number(value))?.label || '-'

const open = (row: any) => {
  view.value = {
    mobile: row.mobile,
    userId: row.userId,
    userType: row.userType,
    userTypeLabel: labelOf(userTypeOptions, row.userType),
    channelId: row.channelId,
    channelCode: row.channelCode,
    templateId: row.templateId,
    templateCode: row.templateCode,
    templateType: row.templateType,
    templateTypeLabel: labelOf(templateTypeOptions, row.templateType),
    templateContent: row.templateContent,
    templateParams: row.templateParams,
    apiTemplateId: row.apiTemplateId,
    sendStatus: row.sendStatus,
    sendStatusLabel: labelOf(sendStatusOptions, row.sendStatus),
    sendTime: row.sendTime,
    apiSendCode: row.apiSendCode,
    apiSendMsg: row.apiSendMsg,
    apiRequestId: row.apiRequestId,
    apiSerialNo: row.apiSerialNo,
    receiveStatus: row.receiveStatus,
    receiveStatusLabel: labelOf(receiveStatusOptions, row.receiveStatus),
    receiveTime: row.receiveTime,
    apiReceiveCode: row.apiReceiveCode,
    apiReceiveMsg: row.apiReceiveMsg,
    createTime: row.createTime
  }
  activeTab.value = 'logs'
  visible.value = true
}
defineExpose({ open })

const paramsText = computed(() =>
  typeof view.value.templateParams === 'string'
    ? view.value.templateParams
    : JSON.stringify(view.value.templateParams ?? {})
)
const sendText = computed(() => `${view.value.apiSendCode || '-'} | ${view.value.apiSendMsg || '-'}`)
const receiveText = computed(() => `${view.value.apiReceiveCode || '-'} | ${view.value.apiReceiveMsg || '-'}`)

const tabs: TnDetailTab[] = [{ name: 'logs', label: '发送与接收记录' }]

const mainFields = [
  { key: 'mobile', label: '手机号' },
  { key: 'userTypeLabel', label: '用户类型' },
  { key: 'templateTypeLabel', label: '短信类型' },
  { key: 'apiTemplateId', label: 'API 的模板编号' },
  { key: 'createTime', label: '创建时间' }
]
const formatTime = (value?: string | number | null) => (value ? formatDate(value, 'YYYY-MM-DD HH:mm') : '-')
</script>

<template>
  <TnDetailDrawer
    :model-value="visible"
    title="短信详情"
    size="720px"
    :name="view.mobile"
    :status-text="view.sendStatusLabel"
    :status-tone="Number(view.sendStatus) === 10 ? 'success' : Number(view.sendStatus) === 20 ? 'danger' : 'info'"
    :tabs="tabs"
    :active-tab="activeTab"
    @update:active-tab="activeTab = $event"
    @update:modelValue="visible = $event"
  >
    <template #main>
      <div class="detail-section">
        <div class="detail-main-title">短信内容</div>
        <div class="detail-content">{{ view.templateContent || '-' }}</div>
      </div>
      <div class="detail-section">
        <div class="detail-main-title">发送信息</div>
        <div class="detail-grid">
          <div v-for="f in mainFields" :key="f.key" class="detail-item">
            <span class="detail-label">{{ f.label }}</span>
            <span class="detail-value">{{ view[f.key] || '-' }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">用户编号</span>
            <span class="detail-value">{{ view.userId ?? '-' }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">短信渠道</span>
            <span class="detail-value" data-token="channelCode">{{ view.channelCode || '-' }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">模板编号</span>
            <span class="detail-value" data-token="templateId">{{ view.templateId ?? '-' }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">模板编码</span>
            <span class="detail-value" data-token="templateCode">{{ view.templateCode || '-' }}</span>
          </div>
          <div class="detail-item detail-item--full">
            <span class="detail-label">短信参数（发送时快照）</span>
            <span class="detail-value detail-value--mono" data-token="templateParams">{{ paramsText }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">发送状态</span>
            <span class="detail-value">{{ view.sendStatusLabel }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">发送时间</span>
            <span class="detail-value">{{ formatTime(view.sendTime) }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">接收状态</span>
            <span class="detail-value">{{ view.receiveStatusLabel }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">接收时间</span>
            <span class="detail-value">{{ formatTime(view.receiveTime) }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">API 发送结果</span>
            <span class="detail-value">{{ sendText }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">API 短信编号</span>
            <span class="detail-value">{{ view.apiSerialNo || '-' }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">API 请求编号</span>
            <span class="detail-value">{{ view.apiRequestId || '-' }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">API 接收结果</span>
            <span class="detail-value">{{ receiveText }}</span>
          </div>
        </div>
      </div>
    </template>

    <template #tab-logs>
      <ul class="detail-timeline">
        <li class="timeline-item">
          <span class="timeline-dot timeline-dot--primary"></span>
          <div>
            <div class="timeline-title">短信发送</div>
            <div class="timeline-desc">
              {{ formatTime(view.createTime) }} · 渠道 {{ view.channelCode || '-' }} · 收信人 {{ view.mobile || '-' }}（{{ view.userTypeLabel }} {{ view.userId ?? '-' }}）
            </div>
          </div>
        </li>
        <li class="timeline-item">
          <span class="timeline-dot timeline-dot--success"></span>
          <div>
            <div class="timeline-title">网关发送回执</div>
            <div class="timeline-desc">{{ formatTime(view.sendTime) }} · {{ sendText }}</div>
          </div>
        </li>
        <li class="timeline-item">
          <span class="timeline-dot timeline-dot--info"></span>
          <div>
            <div class="timeline-title">接收回执</div>
            <div class="timeline-desc">{{ formatTime(view.receiveTime) }} · {{ view.receiveStatusLabel }} · {{ receiveText }}</div>
          </div>
        </li>
      </ul>
    </template>
  </TnDetailDrawer>
</template>

<style scoped lang="scss">
.detail-section {
  margin-bottom: 16px;
}

.detail-main-title {
  margin-bottom: 12px;
  color: var(--tn-900);
  font-size: var(--fs-body);
  font-weight: 600;
}

.detail-content {
  padding: 12px 14px;
  border: 1px solid var(--tn-200);
  border-radius: var(--tn-radius-md);
  background: var(--tn-050);
  color: var(--tn-800);
  font-size: var(--fs-body);
  line-height: 1.8;
  word-break: break-all;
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

.detail-value--mono {
  font-family: var(--tn-font-mono, monospace);
  font-size: var(--fs-mini);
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

.timeline-dot--success {
  background: var(--tn-success, #0fa87a);
}

.timeline-dot--info {
  background: var(--tn-400);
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
</style>
