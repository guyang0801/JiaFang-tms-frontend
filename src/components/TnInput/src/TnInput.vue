<script lang="ts" setup>
import { ElInput } from 'element-plus'

defineOptions({ name: 'TnInput' })

const props = defineProps({
  modelValue: { type: [String, Number] as any, default: undefined },
  type: { type: String, default: 'text' }, // text | textarea | number | password
  placeholder: { type: String, default: '' },
  size: { type: String as any, default: undefined },
  disabled: { type: Boolean, default: false },
  clearable: { type: Boolean, default: false },
  // 框内右侧字符计数（如 8/200）；传 0 不显示
  maxlength: { type: Number, default: undefined },
  showWordLimit: { type: Boolean, default: false },
  rows: { type: Number, default: 3 },
  width: { type: String, default: '100%' }
})

const emit = defineEmits<{
  (e: 'update:modelValue', v: any): void
  (e: 'change', v: any): void
  (e: 'keyup', evt: KeyboardEvent): void
}>()
</script>

<template>
  <ElInput
    class="tn-input"
    :model-value="modelValue"
    :type="type"
    :placeholder="placeholder"
    :size="size"
    :disabled="disabled"
    :clearable="clearable"
    :maxlength="maxlength"
    :show-word-limit="showWordLimit"
    :rows="rows"
    :style="{ width }"
    v-bind="$attrs"
    @update:model-value="emit('update:modelValue', $event); emit('change', $event)"
    @keyup="emit('keyup', $event)"
  >
    <template v-if="$slots.prepend" #prepend><slot name="prepend" /></template>
    <template v-if="$slots.append" #append><slot name="append" /></template>
    <template v-if="$slots.prefix" #prefix><slot name="prefix" /></template>
    <template v-if="$slots.suffix" #suffix><slot name="suffix" /></template>
  </ElInput>
</template>

<style scoped lang="scss">
.tn-input {
  font-family: var(--tn-font);
  font-size: var(--tn-fs-ctl);
  /* 控件高度令牌 34px（tokens --tn-input-h），与 DESIGN §五 表单口径一致 */
  --el-component-size: var(--tn-input-h);
  --el-input-font-size: var(--tn-fs-ctl);
}
</style>
