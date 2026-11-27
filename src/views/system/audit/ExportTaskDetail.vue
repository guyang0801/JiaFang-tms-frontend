<script lang="ts" setup>
// 导出任务详情抽屉（只读）：上部任务信息，下部筛选条件快照与失败原因（M8-07 可核对口径）
// 令牌静态展开：契约 tokens 双向比对要求每个 data-token 静态出现在模板
import { ref } from 'vue'
import { TnDetailDrawer } from '@/components/TnDetailDrawer'
import { TnStatusTag } from '@/components/TnStatusTag'
import { formatDate } from '@/utils/formatTime'

defineOptions({ name: 'SystemAuditExportTaskDetail' })

const visible = ref(false)
const view = ref<any>({})

const open = (row: any) => {
  view.value = { ...row }
  visible.value = true
}
defineExpose({ open })

const formatTime = (value?: string | number) => (value ? formatDate(value, 'YYYY-MM-DD HH:mm') : '-')
const val = (key: string) => (view.value as any)[key] ?? '-'

const toneOf = (status?: string) =>
  status === '成功' ? 'success' : status === '失败' ? 'danger' : 'primary'
</script>

<template>
  <TnDetailDrawer
    :model-value="visible"
    title="导出任务详情"
    size="720px"
    :name="view.fileName || '导出任务'"
    :status-text="view.taskStatus || ''"
    :status-tone="toneOf(view.taskStatus)"
    :tabs="[{ name: 'main', label: '任务信息' }]"
    active-tab="main"
    @update:modelValue="visible = $event"
  >
    <template #main>
      <div class="detail-section">
        <div class="detail-main-title">任务信息</div>
        <div class="detail-grid">
          <div class="detail-item">
            <span class="detail-label">任务编号</span>
            <span class="detail-value" data-token="id">{{ val('id') }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">导出人</span>
            <span class="detail-value" data-token="exporterName">{{ val('exporterName') }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">来源模块</span>
            <span class="detail-value" data-token="sourceModule">{{ val('sourceModule') }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">导出条数</span>
            <span class="detail-value" data-token="exportCount">{{ val('exportCount') }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">任务状态</span>
            <span class="detail-value" data-token="taskStatus">
              <TnStatusTag :tone="toneOf(view.taskStatus)" :text="view.taskStatus || '-'" />
            </span>
          </div>
          <div class="detail-item">
            <span class="detail-label">脱敏标记</span>
            <span class="detail-value">
              <TnStatusTag :tone="view.masked ? 'success' : 'danger'" :text="view.masked ? '已脱敏' : '未脱敏'" />
            </span>
          </div>
          <div class="detail-item">
            <span class="detail-label">文件名</span>
            <span class="detail-value" data-token="fileName">{{ val('fileName') }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">提交时间</span>
            <span class="detail-value" data-token="createTime">{{ formatTime(view.createTime) }}</span>
          </div>
          <div class="detail-item">
            <span class="detail-label">完成时间</span>
            <span class="detail-value" data-token="finishTime">{{ formatTime(view.finishTime) }}</span>
          </div>
        </div>
      </div>
      <div class="detail-section">
        <div class="detail-main-title">筛选条件快照（与导出内容对账，REQ-083）</div>
        <div class="detail-item detail-item--full">
          <span class="detail-value detail-value--mono" data-token="filterCondition">{{ val('filterCondition') }}</span>
        </div>
        <div v-if="view.taskStatus === '失败'" class="detail-item detail-item--full fail-reason">
          <span class="detail-label">失败原因</span>
          <span class="detail-value detail-value--mono" data-token="failReason">{{ val('failReason') }}</span>
        </div>
        <p class="detail-empty">导出记录本身也是审计证据，不可修改或删除。</p>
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

.fail-reason {
  margin-top: 12px;
}

.detail-empty {
  margin: 12px 0 0;
  color: var(--tn-500);
  font-size: var(--fs-mini);
  line-height: 1.7;
}
</style>
