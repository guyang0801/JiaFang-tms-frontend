<script lang="ts" setup>
import { ElInputNumber } from 'element-plus'
import type { PropType } from 'vue'

defineOptions({ name: 'TnInputNumber' })

const props = defineProps({
  modelValue: { type: Number as any, default: undefined },
  min: { type: Number, default: undefined },
  max: { type: Number, default: undefined },
  step: { type: Number, default: 1 },
  precision: { type: Number, default: undefined },
  disabled: { type: Boolean, default: false },
  controlsPosition: { type: String as PropType<'' | 'right'>, default: undefined },
  width: { type: String, default: '100%' }
})

const emit = defineEmits<{
  (e: 'update:modelValue', v: number | undefined): void
  (e: 'change', v: number | undefined): void
}>()

function handleChange(v: any) {
  emit('update:modelValue', v)
  emit('change', v)
}
</script>

<template>
  <ElInputNumber
    class="tn-input-number"
    :model-value="modelValue"
    :min="min"
    :max="max"
    :step="step"
    :precision="precision"
    :disabled="disabled"
    :controls-position="controlsPosition"
    :style="{ width }"
    v-bind="$attrs"
    @update:model-value="handleChange"
  />
</template>

<style scoped lang="scss">
.tn-input-number {
  font-family: var(--tn-font);
  font-size: var(--tn-fs-ctl);
  /* 控件高度令牌 34px（tokens --tn-input-h），与 DESIGN §五 表单口径一致 */
  --el-component-size: var(--tn-input-h);
  --el-input-number-font-size: var(--tn-fs-ctl);
}
</style>
