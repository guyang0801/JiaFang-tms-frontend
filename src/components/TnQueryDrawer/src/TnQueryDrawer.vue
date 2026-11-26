<script lang="ts" setup>
import { computed, ref, watch } from 'vue'
import type { PropType } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnDatePicker } from '@/components/TnDatePicker'
import { TnDrawer } from '@/components/TnDrawer'
import { TnInput } from '@/components/TnInput'
import { TnInputNumber } from '@/components/TnInputNumber'
import { TnSelect } from '@/components/TnSelect'
import type { TnQueryField } from './types'
import { NO_VALUE_OPS, needsSecondValue } from './operators'

defineOptions({ name: 'TnQueryDrawer' })

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  title: { type: String, default: '高级搜索' },
  size: { type: [String, Number], default: '500px' },
  /** 字段定义列表 */
  fields: { type: Array as PropType<TnQueryField[]>, default: () => [] },
  /** 已生效的条件值（打开抽屉时回填，取消不改动外部状态） */
  conditions: { type: Object as PropType<Record<string, any>>, default: () => ({}) },
  columnCount: { type: Number, default: 2 },
  /** 顶部提示语（如「一字段一行、不可增删；留空的条件不参与查询」） */
  tip: { type: String, default: '' }
})

const emit = defineEmits<{
  (e: 'update:modelValue', v: boolean): void
  (e: 'search', values: Record<string, any>): void
  (e: 'reset'): void
}>()

/** 任一字段带 operators 即进入操作符模式（一字段一行：字段+操作符+值+清空） */
const operatorMode = computed(() => props.fields.some((f) => !!f.operators?.length))

const draft = ref<Record<string, any>>({})

const defaultOp = (f: TnQueryField) => f.defaultOperator || f.operators?.[0]?.value || 'eq'

/** 按当前模式把外部条件初始化为草稿；操作符模式下补 op 默认值 */
const clone = (obj: Record<string, any> = {}) => {
  const out: Record<string, any> = {}
  for (const f of props.fields) {
    if (!operatorMode.value) {
      out[f.key] = obj[f.key]
      continue
    }
    const src = obj[f.key]
    if (src && typeof src === 'object' && 'op' in src) {
      out[f.key] = { op: src.op || defaultOp(f), value: src.value, value2: src.value2 }
    } else {
      out[f.key] = { op: defaultOp(f), value: src ?? '', value2: '' }
    }
  }
  return out
}

// 打开时用外部条件初始化草稿；关闭后清空，避免下次残留
watch(
  () => props.modelValue,
  (open) => {
    if (open) draft.value = clone(props.conditions)
  },
  { immediate: true }
)

const gridStyle = computed(() => ({
  display: 'grid',
  gridTemplateColumns: `repeat(${Math.max(1, props.columnCount)}, minmax(0, 1fr))`,
  gap: 'var(--tn-page-gap)'
}))

const close = () => emit('update:modelValue', false)

/** 查询：只把有值的条件交出去，空值不进查询串 */
const onSearch = () => {
  const values: Record<string, any> = {}
  for (const f of props.fields) {
    const v = draft.value[f.key]
    if (operatorMode.value) {
      const op = v?.op || defaultOp(f)
      const val = v?.value
      const val2 = v?.value2
      const isEmpty = (x: any) =>
        x === undefined || x === null || x === '' || (Array.isArray(x) && x.length === 0)
      if (NO_VALUE_OPS.has(op)) {
        values[f.key] = { op }
        continue
      }
      const empty = isEmpty(val) || (needsSecondValue(op) && isEmpty(val2))
      if (!empty) {
        values[f.key] = needsSecondValue(op) ? { op, value: val, value2: val2 } : { op, value: val }
      }
      continue
    }
    const empty =
      v === undefined ||
      v === null ||
      v === '' ||
      (Array.isArray(v) && v.length === 0)
    if (!empty) values[f.key] = v
  }
  emit('search', values)
  close()
}

const onReset = () => {
  draft.value = clone({})
  emit('reset')
}

/** 操作符模式：清空单个条件的值，保留操作符 */
const clearCondition = (key: string) => {
  if (!draft.value[key]) return
  draft.value[key] = { ...draft.value[key], value: '', value2: '' }
}

/** 数字控件空值要传 undefined，否则 ElInputNumber 会把 '' 显示成 0 并误参与查询 */
const numVal = (v: any) => (v === '' || v === null || v === undefined ? undefined : v)
</script>

<template>
  <TnDrawer
    :model-value="modelValue"
    :title="title"
    :size="size"
    class="tn-query-drawer"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div v-if="tip" class="tn-query-tip">{{ tip }}</div>

    <!-- 操作符模式：一字段一行（字段名 + 操作符 + 值控件 + 清空×） -->
    <div v-if="operatorMode" class="tn-query-adv">
      <div v-for="f in fields" :key="f.key" class="tn-query-adv-row" :data-token="f.token || f.key">
        <span class="tn-query-adv-label">{{ f.label }}</span>
        <div class="tn-query-adv-vals">
          <div class="tn-ctl">
            <TnSelect
              :model-value="draft[f.key]?.op"
              :options="f.operators || []"
              width="100%"
              @update:model-value="draft[f.key] = { ...draft[f.key], op: $event }"
            />
          </div>
          <span v-if="NO_VALUE_OPS.has(draft[f.key]?.op)" class="tn-query-hint">（无需输入值）</span>
          <template v-else-if="needsSecondValue(draft[f.key]?.op)">
            <div class="tn-ctl">
              <TnInputNumber
                v-if="f.type === 'number'"
                :model-value="numVal(draft[f.key]?.value)"
                placeholder="起始值"
                v-bind="f.attrs"
                @update:model-value="draft[f.key] = { ...draft[f.key], value: $event }"
              />
              <TnDatePicker
                v-else
                :model-value="draft[f.key]?.value"
                type="date"
                placeholder="开始日期"
                v-bind="f.attrs"
                @update:model-value="draft[f.key] = { ...draft[f.key], value: $event }"
              />
            </div>
            <span class="tn-query-to">至</span>
            <div class="tn-ctl">
              <TnInputNumber
                v-if="f.type === 'number'"
                :model-value="numVal(draft[f.key]?.value2)"
                placeholder="结束值"
                v-bind="f.attrs"
                @update:model-value="draft[f.key] = { ...draft[f.key], value2: $event }"
              />
              <TnDatePicker
                v-else
                :model-value="draft[f.key]?.value2"
                type="date"
                placeholder="结束日期"
                v-bind="f.attrs"
                @update:model-value="draft[f.key] = { ...draft[f.key], value2: $event }"
              />
            </div>
          </template>
          <div v-else class="tn-ctl">
            <TnSelect
              v-if="f.type === 'select'"
              :model-value="draft[f.key]?.value"
              :options="f.options || []"
              placeholder="请选择"
              clearable
              @update:model-value="draft[f.key] = { ...draft[f.key], value: $event }"
            />
            <TnInput
              v-else-if="!f.type || f.type === 'input'"
              :model-value="draft[f.key]?.value"
              :placeholder="f.placeholder || '请输入'"
              clearable
              v-bind="f.attrs"
              @update:model-value="draft[f.key] = { ...draft[f.key], value: $event }"
            />
            <TnInputNumber
              v-else-if="f.type === 'number'"
              :model-value="numVal(draft[f.key]?.value)"
              v-bind="f.attrs"
              @update:model-value="draft[f.key] = { ...draft[f.key], value: $event }"
            />
            <TnDatePicker
              v-else-if="f.type === 'date' || f.type === 'daterange'"
              :model-value="draft[f.key]?.value"
              :type="f.type"
              :placeholder="f.placeholder || '请选择日期'"
              v-bind="f.attrs"
              @update:model-value="draft[f.key] = { ...draft[f.key], value: $event }"
            />
          </div>
        </div>
        <button class="tn-query-adv-clear" title="清空该条件" @click="clearCondition(f.key)">×</button>
      </div>
    </div>

    <!-- 普通模式：网格布局，旧调用方（示例页等）行为不变 -->
    <div v-else class="tn-query-grid" :style="gridStyle">
      <div
        v-for="f in fields"
        :key="f.key"
        class="tn-query-field"
        :style="{ gridColumn: `span ${f.span || 1}` }"
        :data-token="f.token || f.key"
      >
        <label class="tn-query-label">{{ f.label }}</label>
        <TnInput
          v-if="!f.type || f.type === 'input'"
          v-model="draft[f.key]"
          :placeholder="f.placeholder || `请输入${f.label}`"
          clearable
          v-bind="f.attrs"
        />
        <TnSelect
          v-else-if="f.type === 'select'"
          v-model="draft[f.key]"
          :options="f.options || []"
          :placeholder="f.placeholder || `请选择${f.label}`"
          clearable
          filterable
          v-bind="f.attrs"
        />
        <TnDatePicker
          v-else-if="f.type === 'date'"
          v-model="draft[f.key]"
          type="date"
          :placeholder="f.placeholder || `选择${f.label}`"
          v-bind="f.attrs"
        />
        <TnDatePicker
          v-else-if="f.type === 'daterange'"
          v-model="draft[f.key]"
          type="daterange"
          v-bind="f.attrs"
        />
        <TnInputNumber
          v-else-if="f.type === 'number'"
          v-model="draft[f.key]"
          v-bind="f.attrs"
        />
        <TnInput v-else v-model="draft[f.key]" :placeholder="f.placeholder" v-bind="f.attrs" />
      </div>
    </div>

    <template #footer>
      <div class="tn-query-foot">
        <TnButton @click="onReset">重置</TnButton>
        <TnButton variant="primary" icon="ep:search" @click="onSearch">查询</TnButton>
      </div>
    </template>
  </TnDrawer>
</template>

<style scoped lang="scss">
.tn-query-tip {
  margin-bottom: 12px;
  padding: 8px 10px;
  color: var(--tn-600);
  background: var(--tn-050);
  border-radius: var(--tn-radius-sm);
  font-size: var(--fs-mini);
  line-height: 1.6;
}

.tn-query-adv-row {
  display: grid;
  grid-template-columns: 110px 1fr 28px;
  gap: 8px;
  align-items: center;
  margin-bottom: 10px;
}

.tn-query-adv-label {
  color: var(--tn-800);
  font-size: var(--fs-aux);
  font-weight: 600;
}

.tn-query-adv-vals {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;

  .tn-ctl {
    min-width: 0;
  }

  .tn-ctl:first-child {
    flex: 0 0 104px;
  }

  .tn-ctl:last-child {
    flex: 1 1 auto;
  }

  .tn-query-to {
    flex: none;
    color: var(--tn-500);
    font-size: var(--fs-aux);
  }

  .tn-query-hint {
    flex: 1;
    color: var(--tn-500);
    font-size: var(--fs-aux);
  }
}

.tn-query-adv-clear {
  width: 24px;
  height: 24px;
  padding: 0;
  border: none;
  background: transparent;
  color: var(--tn-400);
  font-size: 16px;
  line-height: 1;
  cursor: pointer;

  &:hover {
    color: var(--tn-danger);
  }
}

.tn-query-label {
  display: block;
  margin-bottom: 6px;
  color: var(--tn-800);
  font-size: var(--fs-aux);
  font-weight: 600;
}

/* 三段式抽屉的底部按钮右对齐，主按钮恒最右（DESIGN §五） */
.tn-query-foot {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
</style>
