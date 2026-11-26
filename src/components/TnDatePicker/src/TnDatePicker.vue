<script lang="ts" setup>
import { ElDatePicker } from 'element-plus'
import { computed } from 'vue'

defineOptions({ name: 'TnDatePicker' })

const props = defineProps({
  modelValue: { type: [String, Array, Date] as any, default: undefined },
  // date | daterange | datetime | datetimerange | month | year
  type: { type: String, default: 'date' },
  rangeSeparator: { type: String, default: '至' },
  startPlaceholder: { type: String, default: '开始日期' },
  endPlaceholder: { type: String, default: '结束日期' },
  placeholder: { type: String, default: '选择日期' },
  valueFormat: { type: String, default: 'YYYY-MM-DD' },
  size: { type: String as any, default: undefined },
  disabled: { type: Boolean, default: false },
  clearable: { type: Boolean, default: true },
  width: { type: String, default: '100%' }
})

const emit = defineEmits<{
  (e: 'update:modelValue', v: any): void
  (e: 'change', v: any): void
}>()

const isRange = computed(() => /range/.test(props.type))
</script>

<template>
  <ElDatePicker
    class="tn-date-picker"
    :model-value="modelValue"
    :type="type as any"
    :range-separator="isRange ? rangeSeparator : undefined"
    :start-placeholder="isRange ? startPlaceholder : undefined"
    :end-placeholder="isRange ? endPlaceholder : undefined"
    :placeholder="isRange ? undefined : placeholder"
    :value-format="valueFormat"
    :size="size"
    :disabled="disabled"
    :clearable="clearable"
    :style="{ width }"
    v-bind="$attrs"
    @update:model-value="emit('update:modelValue', $event); emit('change', $event)"
  />
</template>

<style scoped lang="scss">
.tn-date-picker {
  font-family: var(--tn-font);
  font-size: var(--tn-fs-ctl);
  /* 控件高度令牌 34px（tokens --tn-input-h），与 DESIGN §五 表单口径一致 */
  --el-component-size: var(--tn-input-h);
  --el-datepicker-font-size: var(--tn-fs-ctl);
}
</style>
