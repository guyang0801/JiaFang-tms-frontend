<script lang="ts" setup>
// 字典详情抽屉（只读，双栏共用）：上部信息，下部仅「操作记录」tab
// kind = type 左栏字典类型 / data 右栏字典数据；预置字典展示锁定标记
import { computed, ref } from 'vue'
import { TnDetailDrawer } from '@/components/TnDetailDrawer'
import type { TnDetailTab } from '@/components/TnDetailDrawer'
import { formatDate } from '@/utils/formatTime'
import { colorMetaOf, statusMetaOf } from './dict-options'
import { getDictData, getDictType } from '@/api/system/dict'

defineOptions({ name: 'SystemDictDetail' })

const visible = ref(false)
const activeTab = ref('logs')
const kind = ref<'type' | 'data'>('type')
const view = ref<any>({})

const fillView = (row: any) => {
  view.value = {
    id: row.id,
    name: row.name,
    type: row.type,
    dictType: row.dictType,
    label: row.label,
    value: row.value,
    sort: row.sort,
    colorType: row.colorType,
    status: row.status,
    remark: row.remark,
    createTime: row.createTime ? formatDate(row.createTime, 'YYYY-MM-DD HH:mm') : '-',
    creatorName: row.creatorName || '-',
    preset: !!row.preset
  }
}

const open = async (row: any, type: 'type' | 'data' = 'type') => {
  kind.value = type
  fillView(row)
  activeTab.value = 'logs'
  visible.value = true
  // 真链路详情走 GET 接口取最新数据（契约 typeGet/dataGet）；失败回退行数据
  try {
    const fresh: any = type === 'type' ? await getDictType(row.id) : await getDictData(row.id)
    if (fresh) {
      fillView({ ...row, ...fresh, preset: !!row.preset })
    }
  } catch {}
}
defineExpose({ open })

const statusMeta = computed(() => statusMetaOf(view.value.status))
const colorMeta = computed(() => colorMetaOf(view.value.colorType))
const tabs: TnDetailTab[] = [{ name: 'logs', label: '操作记录' }]

const title = computed(() => (kind.value === 'type' ? '字典类型详情' : '字典数据详情'))
const displayName = computed(() => (kind.value === 'type' ? view.value.name : view.value.label))

const mainFields = computed(() =>
  kind.value === 'type'
    ? [
        { key: 'id', label: '字典编号' },
        { key: 'type', label: '字典类型' },
        { key: 'createTime', label: '创建时间' },
        { key: 'creatorName', label: '操作人' }
      ]
    : [
        { key: 'id', label: '数据编号' },
        { key: 'dictType', label: '所属类型' },
        { key: 'value', label: '字典键值' },
        { key: 'sort', label: '排序' },
        { key: 'colorType', label: '颜色样式' },
        { key: 'createTime', label: '创建时间' },
        { key: 'creatorName', label: '操作人' }
      ]
)
</script>

<template>
  <TnDetailDrawer
    :model-value="visible"
    :title="title"
    size="680px"
    :name="displayName"
    :status-text="view.preset ? '预置·锁定' : statusMeta.label"
    :status-tone="view.preset ? 'info' : statusMeta.tone"
    :tabs="tabs"
    :active-tab="activeTab"
    @update:active-tab="activeTab = $event"
    @update:modelValue="visible = $event"
  >
    <template #main>
      <div class="detail-section">
        <div class="detail-main-title">{{ kind === 'type' ? '字典类型' : '字典数据' }}</div>
        <div class="detail-grid">
          <div v-for="f in mainFields" :key="f.key" class="detail-item">
            <span class="detail-label">{{ f.label }}</span>
            <span class="detail-value">{{ f.key === 'colorType' ? colorMeta.label : view[f.key] ?? '-' }}</span>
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
            <div class="timeline-title">{{ view.preset ? '系统预置' : '字典创建' }}</div>
            <div class="timeline-desc">
              {{ view.createTime || '-' }} · 由 {{ view.creatorName }} 创建
            </div>
          </div>
        </li>
      </ul>
      <p class="detail-empty">状态变更与修改记录将在接入审计日志后展示。</p>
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

.detail-timeline {
  margin: 0;
  padding: 0;
  list-style: none;
}

.timeline-item {
  display: flex;
  gap: 10px;
  padding: 6px 0;
}

.timeline-dot {
  width: 8px;
  height: 8px;
  margin-top: 6px;
  border-radius: 50%;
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
  font-size: var(--fs-aux);
}

.detail-empty {
  margin: 12px 0 0;
  color: var(--tn-500);
  font-size: var(--fs-aux);
}
</style>
