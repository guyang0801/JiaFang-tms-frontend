<script lang="ts" setup>
// TnTabs 页签切换（2026-11-27 新增登记件，kernel=ElTabs）
// 解决：管理页多视图切换（如 操作日志与审计 单页三 Tab）需要真 tab 交互，
// 此前页面用 TnButton 拼分段切换器被需求方否决（S3 确认轮：按钮≠页签交互）。
// 门禁约定：data-gate 由页面放在 <TnTabs> 元素上（语义区=整个页签组）；
// 各页签的展示名走 tabs prop，组件内不承载页面契约令牌。
import { computed } from 'vue'

defineOptions({ name: 'TnTabs' })

export interface TnTabItem {
  key: string
  label: string
  /** 可选：页签徽标数 */
  badge?: number | string
}

const props = withDefaults(
  defineProps<{
    /** 当前激活页签 key（v-model） */
    modelValue: string
    /** 页签定义 */
    tabs: TnTabItem[]
    /** 是否可切换；只读视图传 false 可锁定 */
    switchable?: boolean
  }>(),
  { switchable: true }
)

const emit = defineEmits<{
  (e: 'update:modelValue', key: string): void
  (e: 'change', key: string): void
}>()

const activeKey = computed(() => props.modelValue)

const onTabChange = (name: string | number) => {
  const key = String(name)
  if (!props.switchable) return
  if (key === props.modelValue) return
  emit('update:modelValue', key)
  emit('change', key)
}
</script>

<template>
  <el-tabs
    class="tn-tabs"
    :model-value="activeKey"
    @tab-change="onTabChange"
  >
    <el-tab-pane v-for="t in tabs" :key="t.key" :name="t.key" :disabled="!switchable">
      <template #label>
        <span class="tn-tabs__label">
          {{ t.label }}
          <span v-if="t.badge !== undefined && t.badge !== ''" class="tn-tabs__badge">{{ t.badge }}</span>
        </span>
      </template>
      <!-- 内容区由页面按 modelValue 自行渲染（本组件只承载页签头） -->
    </el-tab-pane>
  </el-tabs>
</template>

<style scoped lang="scss">
.tn-tabs {
  --el-color-primary: var(--tn-primary);

  :deep(.el-tabs__header) {
    margin: 0;
  }

  :deep(.el-tabs__nav-wrap::after) {
    height: 1px;
    background: var(--tn-200);
  }

  :deep(.el-tabs__item) {
    height: 40px;
    color: var(--tn-600);
    font-size: var(--fs-body);

    &:hover {
      color: var(--tn-primary);
    }

    &.is-active {
      color: var(--tn-primary);
      font-weight: 600;
    }
  }

  :deep(.el-tabs__active-bar) {
    background: var(--tn-grad-brand);
  }
}

.tn-tabs__label {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.tn-tabs__badge {
  min-width: 18px;
  padding: 0 5px;
  border-radius: 9px;
  background: var(--pill-danger-bg);
  color: var(--pill-danger-text);
  font-size: var(--fs-mini);
  font-weight: 600;
  line-height: 18px;
  text-align: center;
}
</style>
