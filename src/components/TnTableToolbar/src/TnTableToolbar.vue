<script lang="ts" setup>
import type { PropType } from 'vue'
import { TnButton } from '@/components/TnButton'
import type { TnToolbarAction, TnToolbarPrimaryAction } from './types'

defineOptions({ name: 'TnTableToolbar' })

const props = defineProps({
  /** 当前选中条数（页面把 TnTable 的 selection-change 结果条数传进来） */
  selectedCount: { type: Number, default: 0 },
  /** 总数，可选；传了就在右侧显示「共 N 条」 */
  total: { type: Number, default: undefined },
  /** 批量动作：危险动作由调用方用 variant='danger' 声明 */
  actions: { type: Array as PropType<TnToolbarAction[]>, default: () => [] },
  showRefresh: { type: Boolean, default: true },
  showImport: { type: Boolean, default: false },
  showExport: { type: Boolean, default: false },
  showColumns: { type: Boolean, default: true },
  /** 未选中时是否保留批量区（默认隐藏，避免空条占位） */
  hideBatchWhenEmpty: { type: Boolean, default: true },
  /** 主操作按钮（如新建），常驻 primary，点击以 key 回填 action 事件 */
  primaryAction: { type: Object as PropType<TnToolbarPrimaryAction>, default: undefined },
  /** 启用主按钮条模式：所有主操作收进同一行、常驻不换行（租户管理原型头部口径） */
  asPrimaryBar: { type: Boolean, default: false }
})

const emit = defineEmits<{
  (e: 'action', key: string): void
  (e: 'clear'): void
  (e: 'refresh'): void
  (e: 'import'): void
  (e: 'export'): void
  (e: 'columns'): void
}>()

const showBatch = () => !props.hideBatchWhenEmpty || props.selectedCount > 0

/** 同时发通用 action 与语义事件，兼容两种调用方式 */
const onAction = (key: string) => {
  emit('action', key)
  if (key === 'import') emit('import')
  if (key === 'export') emit('export')
}
/** 批量动作未选中时一律禁用；always 项（导入/导出等）不受影响 */
const actionDisabled = (a: TnToolbarAction) =>
  !a.always && props.selectedCount === 0
</script>

<template>
  <div class="tn-toolbar" :class="{ 'tn-toolbar--bar': asPrimaryBar }">
    <!-- 主按钮条模式：新建 | 导入 导出 批量删除（未选中禁用） | 列设置 刷新，全部同行不换行 -->
    <template v-if="asPrimaryBar">
      <TnButton
        v-if="primaryAction"
        variant="primary"
        :icon="primaryAction.icon"
        :disabled="primaryAction.disabled"
        :title="primaryAction.disabled ? primaryAction.disabledTip || '请先满足前置条件' : undefined"
        @click="emit('action', primaryAction.key)"
      >
        {{ primaryAction.label }}
      </TnButton>
      <span v-if="primaryAction && actions.length" class="tn-toolbar__divider" aria-hidden="true"></span>
      <template v-for="a in actions" :key="a.key">
        <span v-if="a.divider" class="tn-toolbar__divider" aria-hidden="true"></span>
        <TnButton
          :variant="a.variant || 'default'"
          :icon="a.icon"
          :circle="a.iconOnly"
          :disabled="actionDisabled(a)"
          :title="actionDisabled(a) ? '请先勾选数据' : undefined"
          @click="onAction(a.key)"
        >
          {{ a.iconOnly ? '' : a.label }}
        </TnButton>
      </template>
      <span v-if="showColumns || showRefresh" class="tn-toolbar__divider" aria-hidden="true"></span>
      <TnButton v-if="showColumns" icon="ep:operation" @click="emit('columns')">列设置</TnButton>
      <TnButton v-if="showRefresh" icon="ep:refresh" circle title="刷新" @click="emit('refresh')" />
    </template>

    <!-- 旧模式：左侧选中计数 + 批量动作，右侧工具入口 -->
    <template v-else>
      <div class="tn-toolbar__left">
        <template v-if="showBatch()">
          <span class="tn-toolbar__count">已选 <b>{{ selectedCount }}</b> 项</span>
          <TnButton variant="text" :disabled="selectedCount === 0" @click="emit('clear')">清空</TnButton>
          <span class="tn-toolbar__divider" aria-hidden="true"></span>
          <TnButton
            v-for="a in actions"
            :key="a.key"
            :variant="a.variant || 'default'"
            :icon="a.icon"
            :disabled="actionDisabled(a)"
            @click="onAction(a.key)"
          >
            {{ a.label }}
          </TnButton>
        </template>
      </div>

      <div class="tn-toolbar__right">
        <span v-if="total !== undefined" class="tn-toolbar__total">共 {{ total }} 条</span>
        <TnButton v-if="showRefresh" icon="ep:refresh" @click="emit('refresh')">刷新</TnButton>
        <TnButton v-if="showImport" icon="ep:upload" @click="emit('import')">导入</TnButton>
        <TnButton v-if="showExport" icon="ep:download" @click="emit('export')">导出</TnButton>
        <TnButton v-if="showColumns" icon="ep:operation" @click="emit('columns')">列设置</TnButton>
      </div>
    </template>
  </div>
</template>

<style scoped lang="scss">
.tn-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: var(--tn-btn-h);
  font-family: var(--tn-font);
  font-size: var(--tn-fs-ctl);

  /* 主按钮条模式：所有按钮收在同一行、靠右、不换行 */
  &--bar {
    justify-content: flex-end;
    flex-wrap: nowrap;
    gap: 8px;
  }
}

.tn-toolbar__left,
.tn-toolbar__right {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
}

.tn-toolbar__count {
  color: var(--tn-600);
  font-size: var(--fs-aux);

  b {
    color: var(--tn-primary);
    font-weight: 600;
    padding: 0 2px;
  }
}

.tn-toolbar__divider {
  width: 1px;
  height: 16px;
  background: var(--tn-300);
  flex: none;
}

.tn-toolbar__total {
  color: var(--tn-500);
  font-size: var(--fs-aux);
}
</style>
