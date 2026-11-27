<script lang="ts" setup>
// 邮件记录 · 详情抽屉（只读：发送快照 + 接收信息；就地 Tn 化为 TnDetailDrawer）
import { computed, ref } from 'vue'
import { TnDetailDrawer } from '@/components/TnDetailDrawer'
import type { TnDetailTab } from '@/components/TnDetailDrawer'
import { formatDate } from '@/utils/formatTime'

defineOptions({ name: 'SystemMailLogDetail' })

const visible = ref(false)
const activeTab = ref('logs')
const view = ref<any>({})

const userTypeOptions = [
  { label: '管理员', value: 2 },
  { label: '会员', value: 1 }
]
const sendStatusOptions = [
  { label: '初始化', value: 0 },
  { label: '发送成功', value: 10 },
  { label: '发送失败', value: 20 },
  { label: '不发送', value: 30 }
]
const labelOf = (options: { label: string; value: number }[], value: any) =>
  options.find((o) => o.value === Number(value))?.label || '-'
const mailsTextOf = (mails?: string[] | null) => (mails && mails.length ? mails.join('、') : '-')

const open = (row: any) => {
  view.value = {
    accountId: row.accountId,
    fromMail: row.fromMail,
    templateId: row.templateId,
    templateCode: row.templateCode,
    templateNickname: row.templateNickname,
    templateTitle: row.templateTitle,
    templateContent: row.templateContent,
    templateParams: row.templateParams,
    userId: row.userId,
    userType: row.userType,
    userTypeLabel: labelOf(userTypeOptions, row.userType),
    toMails: row.toMails,
    toMailsText: mailsTextOf(row.toMails),
    ccMails: row.ccMails,
    ccMailsText: mailsTextOf(row.ccMails),
    bccMails: row.bccMails,
    bccMailsText: mailsTextOf(row.bccMails),
    sendStatus: row.sendStatus,
    sendStatusLabel: labelOf(sendStatusOptions, row.sendStatus),
    sendTime: row.sendTime,
    sendMessageId: row.sendMessageId,
    sendException: row.sendException,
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

const tabs: TnDetailTab[] = [{ name: 'logs', label: '发送记录' }]

const mainFields = [
  { key: 'userTypeLabel', label: '用户类型' },
  { key: 'createTime', label: '创建时间' }
]
const formatTime = (value?: string | number | null) => (value ? formatDate(value, 'YYYY-MM-DD HH:mm') : '-')
</script>

<template>
  <TnDetailDrawer
    :model-value="visible"
    title="邮件详情"
    size="720px"
    :name="view.templateTitle"
    :status-text="view.sendStatusLabel"
    :status-tone="Number(view.sendStatus) === 10 ? 'success' : Number(view.sendStatus) === 20 ? 'danger' : 'info'"
    :tabs="tabs"
    :active-tab="activeTab"
    @update:active-tab="activeTab = $event"
    @update:modelValue="visible = $event"
  >
    <template #main>
      <div class="detail-section">
        <div class="detail-main-title">邮件内容</div>
        <div class="detail-content" data-token="templateContent" v-dompurify-html="view.templateContent || ''"></div>
      </div>
      <div class="detail-section">
        <div class="detail-main-title">发送信息</div>
        <div class="detail-grid">
          <div v-for="f in mainFields" :key="f.key" class="detail-item">
            <span class="detail-label">{{ f.label }}</span>
            <span class="detail-value">{{ view[f.key] || '-' }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">发件邮箱</span>
            <span class="detail-value" data-token="fromMail">{{ view.fromMail || '-' }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">邮箱账号</span>
            <span class="detail-value" data-token="accountId">{{ view.accountId ?? '-' }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">接收用户</span>
            <span class="detail-value">{{ view.userId ? `${view.userTypeLabel}（${view.userId}）` : '-' }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">邮件标题</span>
            <span class="detail-value" data-token="templateTitle">{{ view.templateTitle || '-' }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">模版发送人名称</span>
            <span class="detail-value" data-token="templateNickname">{{ view.templateNickname || '-' }}</span>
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
            <span class="detail-label">接收信息</span>
            <span class="detail-value" data-token="toMails">
              收件：{{ view.toMailsText }}<template v-if="view.ccMailsText !== '-'">；抄送：{{ view.ccMailsText }}</template><template v-if="view.bccMailsText !== '-'">；密送：{{ view.bccMailsText }}</template>
            </span>
          </div>
          <div class="detail-item detail-item--full">
            <span class="detail-label">邮件参数（发送时快照）</span>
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
            <span class="detail-label">发送返回的消息编号</span>
            <span class="detail-value">{{ view.sendMessageId || '-' }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">发送异常</span>
            <span class="detail-value">{{ view.sendException || '-' }}</span>
          </div>
        </div>
      </div>
    </template>

    <template #tab-logs>
      <ul class="detail-timeline">
        <li class="timeline-item">
          <span class="timeline-dot timeline-dot--primary"></span>
          <div>
            <div class="timeline-title">邮件创建</div>
            <div class="timeline-desc">
              {{ formatTime(view.createTime) }} · 发件邮箱 {{ view.fromMail || '-' }} · 模版发送人 {{ view.templateNickname || '-' }}
            </div>
          </div>
        </li>
        <li class="timeline-item">
          <span class="timeline-dot timeline-dot--success"></span>
          <div>
            <div class="timeline-title">邮件发送</div>
            <div class="timeline-desc">{{ formatTime(view.sendTime) }} · {{ view.sendStatusLabel }} · 收件 {{ view.toMailsText }}</div>
          </div>
        </li>
        <li v-if="Number(view.sendStatus) === 20" class="timeline-item">
          <span class="timeline-dot timeline-dot--danger"></span>
          <div>
            <div class="timeline-title">发送异常</div>
            <div class="timeline-desc">{{ view.sendException || '-' }}</div>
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

.timeline-dot--danger {
  background: var(--tn-danger, #e34d59);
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
