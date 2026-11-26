<script lang="ts" setup>
import { ElSelect, ElOption } from 'element-plus'
import { computed } from 'vue'

defineOptions({ name: 'TnSelect' })

const props = defineProps({
  modelValue: { type: [String, Number, Boolean, Array] as any, default: undefined },
  // 选项：[{ label, value, disabled? }] 或字符串数组
  options: { type: Array as any, default: () => [] },
  placeholder: { type: String, default: '请选择' },
  size: { type: String as any, default: undefined },
  clearable: { type: Boolean, default: false },
  multiple: { type: Boolean, default: false },
  disabled: { type: Boolean, default: false },
  filterable: { type: Boolean, default: false },
  width: { type: String, default: '100%' }
})

const emit = defineEmits<{
  (e: 'update:modelValue', v: any): void
  (e: 'change', v: any): void
}>()

const normalized = computed(() =>
  props.options.map((o: any) =>
    typeof o === 'object' ? o : { label: String(o), value: o }
  )
)
</script>

<template>
  <ElSelect
    class="tn-select"
    :model-value="modelValue"
    :placeholder="placeholder"
    :size="size"
    :clearable="clearable"
    :multiple="multiple"
    :disabled="disabled"
    :filterable="filterable"
    :style="{ width }"
    v-bind="$attrs"
    @update:model-value="emit('update:modelValue', $event); emit('change', $event)"
  >
    <ElOption
      v-for="o in normalized"
      :key="String(o.value)"
      :label="o.label"
      :value="o.value"
      :disabled="!!o.disabled"
    />
    <slot />
  </ElSelect>
</template>

<style scoped lang="scss">
.tn-select {
  font-family: var(--tn-font);
  font-size: var(--tn-fs-ctl);
  /* 控件高度令牌 34px（tokens --tn-input-h），与 DESIGN §五 表单口径一致 */
  --el-component-size: var(--tn-input-h);
  --el-select-font-size: var(--tn-fs-ctl);
}
</style>
