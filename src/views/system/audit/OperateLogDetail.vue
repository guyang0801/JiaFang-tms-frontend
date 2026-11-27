<script lang="ts" setup>
// 操作日志详情抽屉（只读）：上部关键字段，下部原始报文信息（PRD §11；DEC-LOG-004 只读不删）
// 令牌静态展开：契约 tokens 双向比对要求每个 data-token 静态出现在模板
import { ref } from 'vue'
import { TnDetailDrawer } from '@/components/TnDetailDrawer'
import { formatDate } from '@/utils/formatTime'

defineOptions({ name: 'SystemAuditOperateLogDetail' })

const visible = ref(false)
const view = ref<any>({})

const open = (row: any) => {
  view.value = { ...row }
  visible.value = true
}
defineExpose({ open })

const formatTime = (value?: string | number) => (value ? formatDate(value, 'YYYY-MM-DD HH:mm') : '-')
const val = (key: string) => (view.value as any)[key] ?? '-'
</script>

<template>
  <TnDetailDrawer
    :model-value="visible"
    title="操作日志详情"
    size="720px"
    :name="view.subType || '操作记录'"
    status-text="只读"
    status-tone="info"
    :tabs="[{ name: 'main', label: '日志信息' }]"
    active-tab="main"
    @update:modelValue="visible = $event"
  >
    <template #main>
      <div class="detail-section">
        <div class="detail-main-title">操作信息</div>
        <div class="detail-grid">
          <div class="detail-item">
            <span class="detail-label">日志编号</span>
            <span class="detail-value" data-token="id">{{ val('id') }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">操作人</span>
            <span class="detail-value" data-token="userName">{{ val('userName') }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">操作模块</span>
            <span class="detail-value" data-token="type">{{ val('type') }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">操作名</span>
            <span class="detail-value" data-token="subType">{{ val('subType') }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">业务编号</span>
            <span class="detail-value" data-token="bizId">{{ val('bizId') }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">操作IP</span>
            <span class="detail-value" data-token="userIp">{{ val('userIp') }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">操作时间</span>
            <span class="detail-value" data-token="createTime">{{ formatTime(view.createTime) }}</span>
          </div>
          <div class="detail-item detail-item--full">
            <span class="detail-label">操作内容</span>
            <span class="detail-value" data-token="action">{{ val('action') }}</span>
          </div>
        </div>
      </div>
      <div class="detail-section">
        <div class="detail-main-title">原始报文</div>
        <div class="detail-grid">
          <div class="detail-item">
            <span class="detail-label">链路追踪</span>
            <span class="detail-value detail-value--mono" data-token="traceId">{{ val('traceId') }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">请求方法</span>
            <span class="detail-value detail-value--mono" data-token="requestMethod">{{ val('requestMethod') }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">请求地址</span>
            <span class="detail-value detail-value--mono" data-token="requestUrl">{{ val('requestUrl') }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">浏览器UA</span>
            <span class="detail-value detail-value--mono" data-token="userAgent">{{ val('userAgent') }}</span>
          </div>
          <div class="detail-item detail-item--full">
            <span class="detail-label">拓展字段</span>
            <span class="detail-value detail-value--mono" data-token="extra">{{ val('extra') }}</span>
          </div>
        </div>
        <p class="detail-empty">日志为审计证据，任何角色不可修改或删除。</p>
      </div>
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

.detail-section + .detail-section {
  margin-top: 18px;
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
  font-family: var(--tn-font-mono, 'JetBrains Mono', Consolas, monospace);
  font-size: var(--fs-mini);
}

.detail-empty {
  margin: 12px 0 0;
  color: var(--tn-500);
  font-size: var(--fs-mini);
  line-height: 1.7;
}
</style>
