<script lang="ts" setup>
// 消息记录 · 消息详情抽屉（只读：快照信息 + 发送与阅读记录）
import { computed, ref } from 'vue'
import { TnDetailDrawer } from '@/components/TnDetailDrawer'
import type { TnDetailTab } from '@/components/TnDetailDrawer'
import { formatDate } from '@/utils/formatTime'

defineOptions({ name: 'SystemNotifyMessageDetail' })

const visible = ref(false)
const activeTab = ref('logs')
const view = ref<any>({})

const open = (row: any) => {
  view.value = {
    templateNickname: row.templateNickname || '-',
    templateTypeLabel: Number(row.templateType) === 1 ? '通知公告' : Number(row.templateType) === 2 ? '系统消息' : '-',
    templateCode: row.templateCode,
    templateId: row.templateId,
    templateContent: row.templateContent,
    templateParams: row.templateParams,
    userId: row.userId,
    userType: row.userType,
    userTypeLabel: Number(row.userType) === 2 ? '管理员' : Number(row.userType) === 1 ? '会员' : '-',
    readStatus: row.readStatus,
    readTime: row.readTime,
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
const readText = computed(() => (view.value.readStatus ? '已读' : '未读'))

const tabs: TnDetailTab[] = [{ name: 'logs', label: '发送与阅读记录' }]

const mainFields = [
  { key: 'userId', label: '用户编号' },
  { key: 'userTypeLabel', label: '用户类型' },
  { key: 'templateNickname', label: '发送人名称' },
  { key: 'templateTypeLabel', label: '模板类型' },
  { key: 'createTime', label: '发送时间' }
]
</script>

<template>
  <TnDetailDrawer
    :model-value="visible"
    title="消息详情"
    size="720px"
    :name="view.templateNickname"
    :status-text="readText"
    :status-tone="view.readStatus ? 'success' : 'info'"
    :tabs="tabs"
    :active-tab="activeTab"
    @update:active-tab="activeTab = $event"
    @update:modelValue="visible = $event"
  >
    <template #main>
      <div class="detail-section">
        <div class="detail-main-title">消息内容</div>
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
            <span class="detail-label">模板编码</span>
            <span class="detail-value" data-token="templateCode">{{ view.templateCode || '-' }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">模板编号</span>
            <span class="detail-value" data-token="templateId">{{ view.templateId ?? '-' }}</span>
          </div>
          <div class="detail-item detail-item--full">
            <span class="detail-label">模板参数（发送时快照，重发依据）</span>
            <span class="detail-value detail-value--mono" data-token="templateParams">{{ paramsText }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">是否已读</span>
            <span class="detail-value">{{ readText }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">阅读时间</span>
            <span class="detail-value">{{ view.readTime ? formatDate(view.readTime, 'YYYY-MM-DD HH:mm') : '-' }}</span>
          </div>
        </div>
      </div>
    </template>

    <template #tab-logs>
      <ul class="detail-timeline">
        <li class="timeline-item">
          <span class="timeline-dot timeline-dot--primary"></span>
          <div>
            <div class="timeline-title">消息发送</div>
            <div class="timeline-desc">{{ view.createTime ? formatDate(view.createTime, 'YYYY-MM-DD HH:mm') : '-' }} · 发送人 {{ view.templateNickname }} · 收件人 {{ view.userTypeLabel }} {{ view.userId }}</div>
          </div>
        </li>
        <li v-if="view.readStatus" class="timeline-item">
          <span class="timeline-dot timeline-dot--success"></span>
          <div>
            <div class="timeline-title">收件人已读</div>
            <div class="timeline-desc">{{ view.readTime ? formatDate(view.readTime, 'YYYY-MM-DD HH:mm') : '-' }}</div>
          </div>
        </li>
      </ul>
      <p class="detail-empty">完整发送链路与失败重试记录将在接入审计日志后展示。</p>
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
