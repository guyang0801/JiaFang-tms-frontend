<script lang="ts" setup>
// 单据编号规则导出任务中心抽屉（仅任务中心，无导入 Tab，对齐 CarrierAccountExport/DictExport 先例）
// 导出禁前端同步下载（PRD §13 io.export 口径）；任务列表与轮询由 useExportTask 收口
import { ref } from 'vue'
import type { ExportTaskItem } from '@/hooks/web/useExportTask'
import { TnButton } from '@/components/TnButton'
import { TnDrawer } from '@/components/TnDrawer'
import { TnStatusTag } from '@/components/TnStatusTag'

defineOptions({ name: 'SystemNoRuleExport' })

defineProps<{
  tasks: ExportTaskItem[]
  downloadTask?: (id: string) => Promise<void> | void
}>()

const emit = defineEmits<{
  (e: 'download', id: string): void
}>()

const visible = ref(false)

const open = () => {
  visible.value = true
}

const shortId = (id: string) => (id.length > 18 ? `${id.slice(0, 8)}…${id.slice(-6)}` : id)
const canDownload = (t: ExportTaskItem) => t.status === '成功'

defineExpose({ open })
</script>

<template>
  <TnDrawer :model-value="visible" title="导出任务中心" size="720px" @update:model-value="visible = $event">
    <div class="task-body">
      <div class="task-tip">
        <span class="task-tip-mark">i</span>
        <p>导出走任务中心异步生成 .xlsx，完成后在任务列表点「下载」；系统不做前端同步导出。</p>
      </div>
      <div v-if="!tasks.length" class="task-empty">暂无任务。提交导出后在此查看进度与结果。</div>
      <table v-else class="task-table">
        <thead>
          <tr>
            <th>任务号</th>
            <th>类型</th>
            <th>文件</th>
            <th>状态</th>
            <th>结果</th>
            <th>提交时间</th>
            <th>操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="t in tasks" :key="t.id">
            <td :title="t.id">{{ shortId(t.id) }}</td>
            <td>{{ t.type }}</td>
            <td>{{ t.name }}</td>
            <td><TnStatusTag :tone="t.tone" :text="t.status" /></td>
            <td>{{ t.summary }}</td>
            <td>{{ t.time }}</td>
            <td>
              <TnButton v-if="canDownload(t)" variant="text" @click="downloadTask?.(t.id) || emit('download', t.id)">
                下载
              </TnButton>
              <span v-else class="task-muted">—</span>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <template #footer>
      <div class="task-foot">
        <TnButton @click="visible = false">关 闭</TnButton>
      </div>
    </template>
  </TnDrawer>
</template>

<style scoped lang="scss">
.task-tip {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 14px;
  padding: 9px 12px;
  border: 1px solid var(--pill-info-bd);
  border-radius: var(--tn-radius-md);
  background: var(--pill-info-bg);
  color: var(--tn-600);
  font-size: var(--fs-aux);
  line-height: 1.7;

  p {
    margin: 0;
  }
}

.task-tip-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  margin-top: 1px;
  border-radius: 50%;
  background: var(--tn-primary);
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  flex: none;
}

.task-empty {
  padding: 28px 0;
  color: var(--tn-600);
  font-size: var(--fs-aux);
  text-align: center;
}

.task-table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--fs-aux);

  th,
  td {
    padding: 8px 10px;
    border-bottom: 1px solid var(--tn-150);
    text-align: left;
    white-space: nowrap;
  }

  th {
    color: var(--tn-600);
    font-weight: 600;
  }

  td {
    color: var(--tn-800);
  }
}

.task-muted {
  color: var(--tn-400);
}

.task-foot {
  display: flex;
  justify-content: flex-end;
}
</style>
