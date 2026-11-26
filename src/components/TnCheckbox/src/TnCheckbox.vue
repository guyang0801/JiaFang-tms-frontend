<script lang="ts" setup>
import { ElCheckbox } from 'element-plus'

defineOptions({ name: 'TnCheckbox' })

const props = defineProps({
  modelValue: { type: [Boolean, Array] as any, default: false },
  label: { type: [String, Number, Boolean] as any, default: undefined },
  disabled: { type: Boolean, default: false },
  indeterminate: { type: Boolean, default: false }
})

const emit = defineEmits<{
  (e: 'update:modelValue', v: any): void
  (e: 'change', v: any): void
}>()
</script>

<template>
  <ElCheckbox
    class="tn-checkbox"
    :model-value="modelValue"
    :label="label"
    :disabled="disabled"
    :indeterminate="indeterminate"
    v-bind="$attrs"
    @update:model-value="emit('update:modelValue', $event); emit('change', $event)"
  >
    <slot />
  </ElCheckbox>
</template>

<style scoped lang="scss">
.tn-checkbox {
  font-family: var(--tn-font);
  font-size: var(--tn-fs-ctl);
  --el-checkbox-font-size: var(--tn-fs-ctl);
}
</style>
