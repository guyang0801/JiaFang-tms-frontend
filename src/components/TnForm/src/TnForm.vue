<script lang="ts" setup>
import { ElForm, ElFormItem } from 'element-plus'
import type { FormInstance } from 'element-plus'
import { TnHelpTip } from '@/components/TnHelpTip'
import { computed, ref, type PropType } from 'vue'

defineOptions({ name: 'TnForm' })

const props = defineProps({
  model: { type: Object as any, default: () => ({}) },
  // 字段：[{ key, label, required?, help?, span?, slot?, rules? }]
  // span=2 独占整行；slot 具名作用域 { field, model }；不传 slot 时渲染只读文本
  fields: { type: Array as any, default: () => [] },
  rules: { type: Object as any, default: () => ({}) },
  labelWidth: { type: [String, Number], default: 'auto' },
  disabled: { type: Boolean, default: false },
  // inline=true 用于搜索卡（一行排布、无 label-position=top 网格）
  inline: { type: Boolean, default: false },
  // 网格列数（非 inline 时生效）
  columnCount: { type: Number, default: 2 },
  labelPosition: { type: String as PropType<'top' | 'left' | 'right'>, default: 'top' },
  // raw=true：不渲染 fields 网格，直接透传默认插槽（配方表单模板的 @slot 围栏逐字段展开场景）
  raw: { type: Boolean, default: false }
})

const emit = defineEmits<{ (e: 'submit', model: any): void }>()

const formRef = ref<FormInstance>()

// 暴露 EP 表单句柄，保留 formRef.validate() 行为契约（配方提交前校验）
function validate(callback?: (valid: boolean, fields?: any) => void) {
  return formRef.value?.validate(callback as any)
}
function validateField(props: string | string[], callback?: (errorMessage: string) => void) {
  return formRef.value?.validateField(props as any, callback as any)
}
function resetFields() {
  return formRef.value?.resetFields()
}
function clearValidate(props?: string | string[]) {
  return formRef.value?.clearValidate(props as any)
}
defineExpose({ validate, validateField, resetFields, clearValidate, formRef })

const gridStyle = computed(() => ({
  gridTemplateColumns: `repeat(${props.columnCount}, minmax(0, 1fr))`
}))

// fields 里内联声明的 rules 合并进 rules（避免模板逐字段写 :rules）
const mergedRules = computed(() => {
  const r: any = { ...props.rules }
  for (const f of props.fields) {
    if (f.rules && !r[f.key]) r[f.key] = f.rules
  }
  return r
})

// 必填星号唯一来源 = rules（DESIGN §五「必填星号由 EP rules 联动，禁止两套必填逻辑」）：
// 支持 [ { required: true } ] 与 { required: true } 两种写法；不再读 fields[].required
const requiredKeys = computed(() => {
  const set = new Set<string>()
  for (const [key, val] of Object.entries(mergedRules.value || {})) {
    const list = Array.isArray(val) ? val : [val]
    if (list.some((r: any) => r && r.required)) set.add(key)
  }
  return set
})
</script>

<template>
  <ElForm
    ref="formRef"
    class="tn-form"
    :class="{ 'tn-form--inline': inline }"
    :model="model"
    :rules="mergedRules"
    :label-width="labelWidth as any"
    :label-position="inline ? undefined : labelPosition"
    :inline="inline"
    :disabled="disabled"
    hide-required-asterisk
    v-bind="$attrs"
    @submit.prevent="emit('submit', model)"
  >
    <slot v-if="raw"></slot>
    <div v-else-if="!inline" class="tn-form-grid" :style="gridStyle">
      <ElFormItem
        v-for="f in fields"
        :key="f.key"
        :prop="f.key"
        :label="f.label"
        :class="{ 'tn-field-full': f.span === 2 }"
      >
        <template #label>
          <span class="tn-label">
            <i v-if="requiredKeys.has(f.key)" class="req">*</i>{{ f.label }}
            <TnHelpTip v-if="f.help" :text="f.help" />
          </span>
        </template>
        <slot :name="f.slot || f.key" :field="f" :model="model"></slot>
      </ElFormItem>
    </div>
    <!-- inline 模式：字段直接平铺，slot 由调用方给 -->
    <template v-if="inline">
      <slot
        v-for="f in fields"
        :key="f.key"
        :name="f.slot || f.key"
        :field="f"
        :model="model"
      ></slot>
    </template>
    <slot name="footer"></slot>
  </ElForm>
</template>

<style scoped lang="scss">
.tn-form {
  font-family: var(--tn-font);
  font-size: var(--tn-fs-ctl);
  /* 表单内控件高度走令牌（DESIGN §五：输入框 34px）；不改全局，避免影响冻结的登录页 */
  --el-component-size: var(--tn-input-h);
}
.tn-form-grid {
  display: grid;
  gap: 16px 22px;
}
.tn-field-full {
  grid-column: 1 / -1;
}
.tn-label {
  font-size: var(--fs-table);
  font-weight: 600;
  color: var(--tn-800);
}
.tn-label .req {
  color: var(--tn-danger);
  font-style: normal;
  margin-right: 4px;
}
.tn-form--inline {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 12px;
  align-items: center;
}
</style>
