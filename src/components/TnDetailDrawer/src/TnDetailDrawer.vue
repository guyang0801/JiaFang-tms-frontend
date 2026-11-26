<script lang="ts" setup>
// 详情抽屉公共壳：标题 + 名称/状态 + 上部主要信息 + 下部 tab
// 页面只注入 main / tab-<name> 插槽，不写 el-tabs、详情头与分隔线。
import { computed } from 'vue'
import type { PropType } from 'vue'
import { ElTabPane, ElTabs } from 'element-plus'
import { TnDrawer } from '@/components/TnDrawer'
import { TnStatusTag } from '@/components/TnStatusTag'
import type { TnDetailTab } from './types'

defineOptions({ name: 'TnDetailDrawer' })

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  title: { type: String, default: '详情' },
  size: { type: [String, Number], default: '720px' },
  name: { type: String, default: '' },
  statusText: { type: String, default: '' },
  statusTone: { type: String, default: 'neutral' },
  tabs: { type: Array as PropType<TnDetailTab[]>, default: () => [] },
  activeTab: { type: String, default: '' }
})

const emit = defineEmits<{
  (e: 'update:modelValue', v: boolean): void
  (e: 'update:activeTab', v: string): void
}>()

const currentTab = computed({
  get: () => props.activeTab || props.tabs[0]?.name || '',
  set: (v: string) => emit('update:activeTab', v)
})
</script>

<template>
  <TnDrawer
    class="tn-detail-drawer"
    :model-value="modelValue"
    :title="title"
    :size="size"
    v-bind="$attrs"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="tn-detail-head">
      <span class="tn-detail-name">{{ name || '-' }}</span>
      <TnStatusTag v-if="statusText" :tone="statusTone" :text="statusText" />
      <slot name="meta" />
    </div>

    <section v-if="$slots.main" class="tn-detail-main">
      <slot name="main" />
    </section>

    <ElTabs v-if="tabs.length" v-model="currentTab" class="tn-detail-tabs">
      <ElTabPane v-for="tab in tabs" :key="tab.name" :label="tab.label" :name="tab.name">
        <slot :name="`tab-${tab.name}`" />
      </ElTabPane>
    </ElTabs>

    <template v-if="$slots.footer" #footer>
      <slot name="footer" />
    </template>
  </TnDrawer>
</template>

<style scoped lang="scss">
.tn-detail-head {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 14px;
}

.tn-detail-name {
  color: var(--tn-900);
  font-size: var(--fs-title);
  font-weight: 600;
}

.tn-detail-main {
  padding: 14px 16px;
  margin-bottom: 14px;
  background: var(--tn-050);
  border: 1px solid var(--tn-200);
  border-radius: var(--tn-radius);
}

.tn-detail-tabs {
  :deep(.el-tabs__header) {
    margin: 0 0 14px;
  }

  :deep(.el-tabs__nav-wrap::after) {
    height: 1px;
    background: var(--tn-200);
  }

  :deep(.el-tabs__item) {
    height: 36px;
    color: var(--tn-600);
    font-size: var(--fs-body);
  }

  :deep(.el-tabs__item.is-active) {
    color: var(--tn-primary);
    font-weight: 600;
  }
}
</style>
