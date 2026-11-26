<script lang="ts" setup>
import { computed, ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnColumnSetting } from '@/components/TnColumnSetting'
import { TnPagination } from '@/components/TnPagination'
import { TnStatusTag } from '@/components/TnStatusTag'
import { TnTable } from '@/components/TnTable'
import { TnTableToolbar } from '@/components/TnTableToolbar'

defineOptions({ name: 'TnColumnSettingExample' })

// 列定义为纯常量字面量（DESIGN §四），列设置只在同一个来源上做显隐与排序
const ALL_COLUMNS = [
  { prop: 'name', label: '客户全称', minWidth: 160 },
  { prop: 'code', label: '客户编码', width: 130 },
  { prop: 'contact', label: '联系人', width: 110 },
  { prop: 'mobile', label: '联系手机', width: 130 },
  { prop: 'status', label: '状态', width: 100, slot: 'status' }
]

const keyColumns = [
  { type: 'selection', prop: 'selection' },
  { type: 'index', label: '序号' }
]

const visible = ref<string[]>(ALL_COLUMNS.map((c) => c.prop))
const order = ref<string[]>(ALL_COLUMNS.map((c) => c.prop))
const fixed = ref<Record<string, 'left' | 'right' | ''>>({})
const settingOpen = ref(false)
const page = ref(1)
const pageSize = ref(10)

// 冻结列必须按「左冻结 → 普通 → 右冻结」入列，否则 el-table 固定列错位
const columns = computed(() => {
  const left: any[] = []
  const mid: any[] = []
  const right: any[] = []
  for (const prop of order.value) {
    if (!visible.value.includes(prop)) continue
    const col = ALL_COLUMNS.find((c) => c.prop === prop)
    if (!col) continue
    const side = fixed.value[prop]
    const item = side ? { ...col, fixed: side } : { ...col, fixed: false }
    if (side === 'left') left.push(item)
    else if (side === 'right') right.push(item)
    else mid.push(item)
  }
  return [...keyColumns, ...left, ...mid, ...right]
})

const rows = [
  { name: '华东物流有限公司', code: 'KH-0001', contact: '张伟', mobile: '13700001111', status: '有效', tone: 'success' },
  { name: '华南供应链有限公司', code: 'KH-0002', contact: '李娜', mobile: '13700002222', status: '待审核', tone: 'warning' },
  { name: '西北仓储有限公司', code: 'KH-0003', contact: '王强', mobile: '13700003333', status: '停用', tone: 'neutral' }
]

const onChange = (payload: {
  visible: string[]
  order: string[]
  fixed: Record<string, 'left' | 'right' | ''>
}) => {
  visible.value = payload.visible
  order.value = payload.order
  fixed.value = payload.fixed || {}
}
</script>

<template>
  <div class="tn-example">
    <div class="ex-section">
      <h3>TnTableToolbar + TnColumnSetting（列设置：锁定列恒冻结，业务列拖拽显隐）</h3>
      <TnTableToolbar :total="rows.length" @columns="settingOpen = true" />
      <TnTable :columns="columns" :data="rows" style="margin-top: 8px">
        <template #status="{ row }">
          <TnStatusTag :tone="row.tone" :text="row.status" />
        </template>
      </TnTable>
      <TnPagination
        v-model:page="page"
        v-model:page-size="pageSize"
        :total="rows.length"
        style="margin-top: 12px"
      />
      <p class="ex-tip">当前可见列：{{ visible.join(' / ') }}</p>

      <TnColumnSetting
        :model-value="settingOpen"
        :columns="ALL_COLUMNS"
        :visible="visible"
        :default-visible="ALL_COLUMNS.map((c) => c.prop)"
        :fixed="fixed"
        @update:model-value="settingOpen = $event"
        @change="onChange"
      />
      <TnButton style="margin-top: 8px" @click="settingOpen = true">打开列设置</TnButton>
    </div>
  </div>
</template>

<style scoped lang="scss">
.tn-example {
  padding: 16px;
  font-family: var(--tn-font);
}
.ex-section h3 {
  margin: 0 0 10px;
  color: var(--tn-900);
  font-size: 14px;
}
.ex-tip {
  margin: 10px 0 0;
  color: var(--tn-500);
  font-size: var(--fs-mini);
}
</style>
