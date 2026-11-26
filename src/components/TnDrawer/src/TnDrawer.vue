<script lang="ts" setup>
import { ElDrawer } from 'element-plus'
import type { PropType } from 'vue'

defineOptions({ name: 'TnDrawer' })

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  title: { type: String, default: '' },
  size: { type: [String, Number], default: '500px' },
  direction: { type: String as PropType<'rtl' | 'ltr' | 'ttb' | 'btt'>, default: 'rtl' },
  appendToBody: { type: Boolean, default: true },
  destroyOnClose: { type: Boolean, default: false },
  beforeClose: { type: Function as any, default: undefined }
})

const emit = defineEmits<{
  (e: 'update:modelValue', v: boolean): void
  (e: 'close'): void
  (e: 'opened'): void
}>()
</script>

<template>
  <ElDrawer
    class="tn-drawer"
    :model-value="modelValue"
    :title="title"
    :size="size"
    :direction="direction"
    :append-to-body="appendToBody"
    :destroy-on-close="destroyOnClose"
    :before-close="beforeClose"
    v-bind="$attrs"
    @update:model-value="emit('update:modelValue', $event)"
    @close="emit('close')"
    @opened="emit('opened')"
  >
    <slot></slot>
    <template v-if="$slots.header" #header><slot name="header"></slot></template>
    <template v-if="$slots.footer" #footer><slot name="footer"></slot></template>
  </ElDrawer>
</template>

<style lang="scss">
/* 三段式 head/body/foot（DESIGN §五）：头尾各有分隔线，正文内边距统一 20px。
   注意：ElDrawer 传送到 body 后不带 data-v 作用域属性，故此处用全局样式 + .tn-drawer 前缀隔离 */
.tn-drawer {
  font-family: var(--tn-font);
  font-size: var(--tn-fs-ctl);
  --el-drawer-padding-primary: 16px;

  .el-drawer__header {
    height: var(--tn-drawer-head-h);
    margin-bottom: 0;
    padding: 0 20px;
    border-bottom: 1px solid var(--tn-200);
    color: var(--tn-900);
    font-size: var(--fs-title);
    font-weight: 600;
  }

  .el-drawer__body {
    padding: 16px 20px;
  }

  .el-drawer__footer {
    padding: 12px 20px;
    border-top: 1px solid var(--tn-200);
  }
}
</style>
