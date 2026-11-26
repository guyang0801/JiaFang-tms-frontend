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

<style scoped lang="scss">
.tn-drawer {
  font-family: var(--tn-font);
  font-size: var(--tn-fs-ctl);
  --el-drawer-padding-primary: var(--tn-space-4, 16px);
}
</style>
