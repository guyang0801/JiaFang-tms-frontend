<script lang="ts" setup>
// 组织详情抽屉（只读）：基本信息 + 层级信息，底部操作记录走 OperateLogApi 真实审计
// 无审计数据时明示「暂无记录」，禁拼假时间线（开发设计-组织管理 §2 UI 一致性承诺）
import { computed, ref } from 'vue'
import { TnDetailDrawer } from '@/components/TnDetailDrawer'
import type { TnDetailTab } from '@/components/TnDetailDrawer'
import { TnStatusTag } from '@/components/TnStatusTag'
import { getOperateLogPage } from '@/api/system/operatelog'
import { depthLabelOf, statusMetaOf } from './organization-options'

defineOptions({ name: 'SystemOrganizationDetail' })

const props = defineProps<{ nodes: any[] }>()

const visible = ref(false)
const activeTab = ref('logs')
const view = ref<any>({})

const logsLoading = ref(false)
const logList = ref<any[]>([])
const logsLoadedFor = ref<number | null>(null)

const loadLogs = async (orgId: number) => {
  if (logsLoadedFor.value === orgId) return
  logsLoading.value = true
  try {
    const data: any = await getOperateLogPage({ pageNo: 1, pageSize: 20, type: '组织', bizId: orgId } as any)
    logList.value = data.list || []
    logsLoadedFor.value = orgId
  } finally {
    logsLoading.value = false
  }
}

const open = (row: any) => {
  const parent = (props.nodes || []).find((item) => Number(item.id) === Number(row.parentId))
  view.value = { ...row, parentName: parent ? parent.name : '—' }
  activeTab.value = 'logs'
  logsLoadedFor.value = null
  visible.value = true
  loadLogs(Number(row.id))
}
defineExpose({ open })

const statusMeta = computed(() => statusMetaOf(view.value.status))
const tabs: TnDetailTab[] = [{ name: 'logs', label: '操作记录' }]

const baseFields = [
  { key: 'name', label: '组织名称' },
  { key: 'code', label: '组织编码' },
  { key: 'leader', label: '负责人' }
]

const levelFields = [
  { key: 'parentName', label: '上级组织' },
  { key: 'depthText', label: '层级深度' },
  { key: 'sort', label: '同级排序' }
]

const depthText = computed(() => depthLabelOf(view.value.depth))
const detailValue = (key: string) => (key === 'depthText' ? depthText.value : view.value[key] || '-')
</script>

<template>
  <TnDetailDrawer
    :model-value="visible"
    title="组织详情"
    size="720px"
    :name="view.name"
    :status-text="statusMeta.label"
    :status-tone="statusMeta.tone"
    :tabs="tabs"
    :active-tab="activeTab"
    data-covers="name,code,parentId,depth,status,leader,sort,remark"
    @update:active-tab="activeTab = $event"
    @update:modelValue="visible = $event"
  >
    <template #meta>
      <TnStatusTag plain tone="neutral" :text="`租户内节点 #${view.id || '-'}`" />
    </template>

    <template #main>
      <div class="detail-section">
        <div class="detail-main-title">基本信息</div>
        <div class="detail-grid">
          <div v-for="f in baseFields" :key="f.key" class="detail-item">
            <span class="detail-label">{{ f.label }}</span>
            <span class="detail-value">{{ detailValue(f.key) }}</span>
          </div>
        </div>
      </div>

      <div class="detail-section">
        <div class="detail-main-title">层级与排序</div>
        <div class="detail-grid">
          <div v-for="f in levelFields" :key="f.key" class="detail-item">
            <span class="detail-label">{{ f.label }}</span>
            <span class="detail-value">{{ detailValue(f.key) }}</span>
          </div>
          <div class="detail-item detail-item--full">
            <span class="detail-label">备注</span>
            <span class="detail-value">{{ view.remark || '-' }}</span>
          </div>
        </div>
      </div>
    </template>

    <template #tab-logs>
      <ul v-if="logList.length" class="detail-timeline">
        <li v-for="log in logList" :key="log.id" class="timeline-item">
          <span class="timeline-dot timeline-dot--primary"></span>
          <div>
            <div class="timeline-title">{{ log.subType || log.type }}</div>
            <div class="timeline-desc">
              {{ log.action || '—' }} · {{ log.creatorName || log.creator || '-' }}
              · {{ log.createTime ? new Date(log.createTime).toLocaleString('zh-CN', { hour12: false }) : '—' }}
            </div>
          </div>
        </li>
      </ul>
      <p v-else class="detail-empty">
        {{ logsLoading ? '正在加载操作记录…' : '暂无操作记录；本节点的创建/编辑/启停/移动/删除将写入审计日志后在此展示。' }}
      </p>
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
