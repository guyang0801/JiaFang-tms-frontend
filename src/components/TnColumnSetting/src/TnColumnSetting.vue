<script lang="ts" setup>
import { ref, watch } from 'vue'
import type { PropType } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnCheckbox } from '@/components/TnCheckbox'
import { TnDialog } from '@/components/TnDialog'
import { TnDrawer } from '@/components/TnDrawer'
import { TnSelect } from '@/components/TnSelect'
import type { TnColumnItem, TnFixedMap, TnFixedSide } from './types'

defineOptions({ name: 'TnColumnSetting' })

const props = defineProps({
  modelValue: { type: Boolean, default: false },
  title: { type: String, default: '列设置' },
  size: { type: [String, Number], default: '500px' },
  /** 业务列（通常直接传 TnTable 的 columns 过滤掉 selection/index） */
  columns: { type: Array as PropType<TnColumnItem[]>, default: () => [] },
  /** 当前可见列（prop 列表）；不传等于全部可见 */
  visible: { type: Array as PropType<string[]>, default: () => [] },
  /** 恢复默认用的可见列；不传则取首屏 props.visible */
  defaultVisible: { type: Array as PropType<string[]>, default: undefined },
  /** 业务列的冻结状态（除锁定 3 列外的自定义冻结）：prop → left/right/'' */
  fixed: { type: Object as PropType<TnFixedMap>, default: () => ({}) },
  /** 恢复默认时的冻结状态；不传等于全部不冻结 */
  defaultFixed: { type: Object as PropType<TnFixedMap>, default: undefined },
  /** 锁定列展示（只读，不可拖动不可取消） */
  locked: {
    type: Array as PropType<TnColumnItem[]>,
    default: () => [
      { prop: 'selection', label: '选择列', fixed: 'left' },
      { prop: 'index', label: '序号列', fixed: 'left' },
      { prop: 'ops', label: '操作列', fixed: 'right' }
    ]
  },
  /** 顶部提示语 */
  tip: {
    type: String,
    default: '业务列可拖拽排序、勾选显隐、下拉改冻结；上方三个锁定列恒显示恒冻结，不参与任何配置，点击「确 认」后生效'
  }
})

const emit = defineEmits<{
  (e: 'update:modelValue', v: boolean): void
  (e: 'update:visible', v: string[]): void
  (e: 'update:fixed', v: TnFixedMap): void
  (e: 'change', payload: { visible: string[]; order: string[]; fixed: TnFixedMap }): void
}>()

const allProps = () => props.columns.map((c) => c.prop)

const order = ref<string[]>([])
const checked = ref<string[]>([])
const fixedState = ref<TnFixedMap>({})
const dragIndex = ref(-1)

const resetVisible = () => {
  const base = props.defaultVisible && props.defaultVisible.length ? props.defaultVisible : allProps()
  checked.value = base.filter((p) => allProps().includes(p))
}

const resetFixed = () => {
  fixedState.value = { ...(props.defaultFixed || {}) }
}

/** 冻结选项：三档（不固定/左固定/右固定）。'none' 仅用于下拉显示，提交时归一为 '' */
const FIXED_NONE = 'none'
const fixedOptions = [
  { label: '不固定', value: FIXED_NONE },
  { label: '左固定', value: 'left' },
  { label: '右固定', value: 'right' }
]

const setFixed = (prop: string, side: string) => {
  const normalized: TnFixedSide = side === 'left' || side === 'right' ? side : ''
  fixedState.value = { ...fixedState.value, [prop]: normalized }
  if (normalized && !checked.value.includes(prop)) checked.value = [...checked.value, prop]
}

// 打开时按外部状态初始化草稿：排序沿用 columns 顺序，显隐沿用 visible
watch(
  () => props.modelValue,
  (open) => {
    if (!open) return
    const keys = allProps()
    const vis = props.visible && props.visible.length ? props.visible : keys
    order.value = [...keys, ...order.value.filter((p) => !keys.includes(p))].filter((p) =>
      keys.includes(p)
    )
    checked.value = vis.filter((p) => keys.includes(p))
    fixedState.value = { ...props.fixed }
  },
  { immediate: true }
)

const labelOf = (prop: string) => props.columns.find((c) => c.prop === prop)?.label || prop

const toggle = (prop: string, on: boolean) => {
  checked.value = on ? [...checked.value, prop] : checked.value.filter((p) => p !== prop)
  // 取消显示时同步解冻，避免「隐藏但冻结」这种非法组合
  if (!on && fixedState.value[prop]) setFixed(prop, '')
}

const onDragStart = (i: number) => {
  dragIndex.value = i
}

const onDragOver = (i: number) => {
  if (dragIndex.value < 0 || dragIndex.value === i) return
  const arr = [...order.value]
  const [moved] = arr.splice(dragIndex.value, 1)
  arr.splice(i, 0, moved)
  order.value = arr
  dragIndex.value = i
}

const onDragEnd = () => {
  dragIndex.value = -1
}

const close = () => emit('update:modelValue', false)

const submit = () => {
  const visible = order.value.filter((p) => checked.value.includes(p))
  const fixed: TnFixedMap = {}
  for (const p of visible) {
    if (fixedState.value[p]) fixed[p] = fixedState.value[p]
  }
  emit('update:visible', visible)
  emit('update:fixed', fixed)
  emit('change', { visible, order: [...order.value], fixed })
  close()
}

// 恢复默认要二次确认（DESIGN §六：恢复默认需二次确认）
const confirmReset = ref(false)
const askReset = () => {
  confirmReset.value = true
}
const doReset = () => {
  order.value = allProps()
  resetVisible()
  resetFixed()
  confirmReset.value = false
}

const fixedLabel = (side?: TnFixedSide) => (side === 'right' ? '右固定' : '左固定')
</script>

<template>
  <TnDrawer
    :model-value="modelValue"
    :title="title"
    :size="size"
    class="tn-col-setting"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <div class="tn-col-tip">{{ tip }}</div>

    <div class="tn-col-section-title">
      <svg class="tn-ico" viewBox="0 0 24 24" width="14" height="14"><rect x="5" y="10" width="14" height="10" rx="2" /><path d="M8 10V7a4 4 0 018 0v3" /></svg>
      锁定列 · 不参与配置
    </div>
    <div v-for="l in locked" :key="l.prop" class="tn-col-locked-row">
      <span class="tn-col-grip" aria-hidden="true">⠿</span>
      <TnCheckbox class="tn-col-disp" :model-value="true" disabled />
      <span class="tn-col-locked-name">{{ l.label }}</span>
      <span class="tn-col-lock-tag">{{ fixedLabel(l.fixed) }}</span>
      <span class="tn-col-lock-tag">锁定</span>
    </div>

    <div class="tn-col-sep"></div>

    <div class="tn-col-section-title">业务列 · 可拖拽 / 显隐 / 固定</div>
    <ul class="tn-col-list">
      <li
        v-for="(prop, i) in order"
        :key="prop"
        class="tn-col-item"
        :class="{ 'is-dragging': dragIndex === i }"
        draggable="true"
        @dragstart="onDragStart(i)"
        @dragover.prevent="onDragOver(i)"
        @dragend="onDragEnd"
      >
        <span class="tn-col-grip" title="拖拽调整顺序">⠿</span>
        <TnCheckbox
          class="tn-col-disp"
          :model-value="checked.includes(prop)"
          @update:model-value="(v: any) => toggle(prop, !!v)"
        />
        <span class="tn-col-name" :title="labelOf(prop)">{{ labelOf(prop) }}</span>
        <TnSelect
          class="tn-col-freeze"
          width="108px"
          :model-value="fixedState[prop] || FIXED_NONE"
          :options="fixedOptions"
          :teleported="true"
          @update:model-value="(v: any) => setFixed(prop, v)"
        />
      </li>
    </ul>

    <template #footer>
      <div class="tn-col-foot">
        <TnButton @click="close">取消</TnButton>
        <TnButton @click="askReset">恢复默认</TnButton>
        <span class="tn-col-foot__gap"></span>
        <TnButton variant="primary" @click="submit">确 认</TnButton>
      </div>
    </template>
  </TnDrawer>

  <TnDialog v-model="confirmReset" title="恢复默认列设置" width="400px">
    <p class="tn-col-dialog-text">将把所有业务列恢复为默认显隐与顺序，当前调整会丢失，是否继续？</p>
    <template #footer>
      <div class="tn-col-foot tn-col-foot--end">
        <TnButton @click="confirmReset = false">取消</TnButton>
        <TnButton variant="primary" @click="doReset">确定恢复</TnButton>
      </div>
    </template>
  </TnDialog>
</template>

<style scoped lang="scss">
.tn-col-tip {
  margin-bottom: 12px;
  padding: 8px 10px;
  color: var(--tn-600);
  background: var(--tn-050);
  border-radius: var(--tn-radius-sm);
  font-size: var(--fs-mini);
  line-height: 1.6;
}

.tn-col-section-title {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 10px 0;
  color: var(--tn-700);
  font-size: var(--fs-aux);
  font-weight: 600;
}

.tn-col-locked-row {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border: 1px dashed var(--tn-300);
  border-radius: var(--tn-radius-sm);
  font-size: var(--fs-aux);
  margin-bottom: 8px;
}

.tn-col-locked-name {
  flex: 1;
  color: var(--tn-600);
}

.tn-col-lock-tag {
  padding: 1px 8px;
  border: 1px solid var(--tn-200);
  border-radius: 10px;
  color: var(--tn-400);
  font-size: 11px;
  white-space: nowrap;
}

.tn-col-sep {
  height: 1px;
  background: var(--tn-200);
  margin: 14px 0;
}

.tn-col-list {
  margin: 0;
  padding: 0;
  list-style: none;
  border: 1px solid var(--tn-200);
  border-radius: var(--tn-radius-sm);
  overflow: hidden;
}

.tn-col-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 10px;
  background: var(--tn-0);
  border-bottom: 1px solid var(--tn-200);
  font-size: var(--fs-aux);
  cursor: grab;

  &:last-child {
    border-bottom: 0;
  }

  &:hover {
    background: var(--tn-row-hover);
  }

  &.is-dragging {
    background: var(--tn-row-cur);
  }
}

.tn-col-grip {
  color: var(--tn-400);
  letter-spacing: -2px;
  flex: none;
  user-select: none;
}

/* 勾选框固定宽、不参与伸缩，避免挤压列名 */
.tn-col-disp {
  flex: none;
}

/* 列名独占剩余宽度，长名省略号，与参考页「勾选框 + 列名 + 固定下拉」同构 */
.tn-col-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  color: var(--tn-800);
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tn-col-freeze {
  width: 108px;
  flex: none;
}

.tn-col-foot {
  display: flex;
  align-items: center;
  gap: 8px;
}

.tn-col-foot__gap {
  flex: 1;
}

.tn-col-foot--end {
  justify-content: flex-end;
}

.tn-col-dialog-text {
  margin: 0;
  color: var(--tn-800);
  font-size: var(--fs-body);
  line-height: 1.7;
}
</style>
