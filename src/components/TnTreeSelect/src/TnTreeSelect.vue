<script lang="ts" setup>
import { ElTreeSelect } from 'element-plus'

defineOptions({ name: 'TnTreeSelect' })

const tnProps = defineProps({
  modelValue: { type: [String, Number, Array] as any, default: undefined },
  data: { type: Array as any, default: () => [] },
  props: { type: Object as any, default: () => ({ label: 'name', children: 'children' }) },
  nodeKey: { type: String, default: 'id' },
  multiple: { type: Boolean, default: false },
  checkStrictly: { type: Boolean, default: false },
  clearable: { type: Boolean, default: true },
  filterable: { type: Boolean, default: false },
  placeholder: { type: String, default: '请选择' },
  disabled: { type: Boolean, default: false },
  width: { type: String, default: '100%' }
})

const emit = defineEmits<{
  (e: 'update:modelValue', v: any): void
  (e: 'change', v: any): void
}>()

function handleChange(v: any) {
  emit('update:modelValue', v)
  emit('change', v)
}
</script>

<template>
  <ElTreeSelect
    class="tn-tree-select"
    :model-value="modelValue"
    :data="data"
    :props="tnProps.props"
    :node-key="nodeKey"
    :multiple="multiple"
    :check-strictly="checkStrictly"
    :clearable="clearable"
    :filterable="filterable"
    :placeholder="placeholder"
    :disabled="disabled"
    :style="{ width }"
    v-bind="$attrs"
    @update:model-value="handleChange"
  />
</template>

<style scoped lang="scss">
.tn-tree-select {
  font-family: var(--tn-font);
  font-size: var(--tn-fs-ctl);
  --el-select-font-size: var(--tn-fs-ctl);
}
</style>
