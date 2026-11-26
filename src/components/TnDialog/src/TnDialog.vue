<script lang="ts" setup>
import { ElDialog } from 'element-plus'

defineOptions({ name: 'TnDialog' })

defineProps({
  modelValue: { type: Boolean, default: false },
  title: { type: String, default: '' },
  width: { type: [String, Number], default: '440px' },
  appendToBody: { type: Boolean, default: true },
  closeOnClickModal: { type: Boolean, default: true },
  beforeClose: { type: Function as any, default: undefined }
})

const emit = defineEmits<{
  (e: 'update:modelValue', v: boolean): void
  (e: 'close'): void
  (e: 'opened'): void
}>()
</script>

<template>
  <ElDialog
    class="tn-dialog"
    :model-value="modelValue"
    :title="title"
    :width="width"
    :append-to-body="appendToBody"
    :close-on-click-modal="closeOnClickModal"
    :before-close="beforeClose"
    v-bind="$attrs"
    @update:model-value="emit('update:modelValue', $event)"
    @close="emit('close')"
    @opened="emit('opened')"
  >
    <slot />
    <template v-if="$slots.header" #header><slot name="header" /></template>
    <template v-if="$slots.footer" #footer><slot name="footer" /></template>
  </ElDialog>
</template>

<style scoped lang="scss">
.tn-dialog {
  font-family: var(--tn-font);
  font-size: var(--tn-fs-ctl);
  --el-dialog-padding-primary: var(--tn-space-4, 16px);
}
</style>
