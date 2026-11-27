<script lang="ts" setup>
// 登录日志详情抽屉（只读）：上部登录信息，下部环境报文（PRD §11）
// 令牌静态展开：契约 tokens 双向比对要求每个 data-token 静态出现在模板
import { ref } from 'vue'
import { TnDetailDrawer } from '@/components/TnDetailDrawer'
import { TnStatusTag } from '@/components/TnStatusTag'
import { formatDate } from '@/utils/formatTime'

defineOptions({ name: 'SystemAuditLoginLogDetail' })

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
    title="登录日志详情"
    size="720px"
    :name="view.username || '登录记录'"
    :status-text="view.logType || ''"
    :status-tone="view.result === '成功' ? 'success' : 'danger'"
    :tabs="[{ name: 'main', label: '日志信息' }]"
    active-tab="main"
    @update:modelValue="visible = $event"
  >
    <template #main>
      <div class="detail-section">
        <div class="detail-main-title">登录信息</div>
        <div class="detail-grid">
          <div class="detail-item">
            <span class="detail-label">日志编号</span>
            <span class="detail-value" data-token="id">{{ val('id') }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">用户账号</span>
            <span class="detail-value" data-token="username">{{ val('username') }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">登录类型</span>
            <span class="detail-value" data-token="logType">{{ val('logType') }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">登录结果</span>
            <span class="detail-value" data-token="result">
              <TnStatusTag :tone="view.result === '成功' ? 'success' : 'danger'" :text="view.result || '-'" />
            </span>
          </div>
          <div class="detail-item">
            <span class="detail-label">登录IP</span>
            <span class="detail-value" data-token="userIp">{{ val('userIp') }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">登录时间</span>
            <span class="detail-value" data-token="createTime">{{ formatTime(view.createTime) }}</span>
          </div>
        </div>
      </div>
      <div class="detail-section">
        <div class="detail-main-title">环境报文</div>
        <div class="detail-grid">
          <div class="detail-item">
            <span class="detail-label">链路追踪</span>
            <span class="detail-value detail-value--mono" data-token="traceId">{{ val('traceId') }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">浏览器UA</span>
            <span class="detail-value detail-value--mono" data-token="userAgent">{{ val('userAgent') }}</span>
          </div>
        </div>
        <p class="detail-empty">登录日志为账号安全审计底座（REQ-100 异常登录策略的数据来源），不可修改或删除。</p>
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
