<script lang="ts" setup>
import { computed, ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnQueryDrawer } from '@/components/TnQueryDrawer'
import type { TnQueryField } from '@/components/TnQueryDrawer'
import { TnSearch } from '@/components/TnSearch'

defineOptions({ name: 'TnQueryDrawerExample' })

// 契约字段同源：抽屉字段定义与表格列/接口参数共用一个来源，页面不再现拼查询条件
const fields: TnQueryField[] = [
  { key: 'tenantCode', label: '分公司编码', placeholder: '如 JH-TJ-001' },
  {
    key: 'status',
    label: '状态',
    type: 'select',
    options: [
      { label: '有效', value: 'enabled' },
      { label: '停用', value: 'disabled' }
    ]
  },
  { key: 'createdRange', label: '创建时间', type: 'daterange', span: 2 },
  { key: 'contact', label: '联系人' },
  { key: 'mobile', label: '联系手机' }
]

const advOpen = ref(false)
const applied = ref<Record<string, any>>({})

const conditions = computed(() => {
  const out: { label: string; value: any }[] = []
  const labelOf = (k: string) => fields.find((f) => f.key === k)?.label || k
  for (const [k, v] of Object.entries(applied.value)) {
    out.push({ label: `${labelOf(k)} = ${Array.isArray(v) ? v.join(' ~ ') : v}`, value: v })
  }
  return out
})

const onSearch = (values: Record<string, any>) => {
  applied.value = values
}

const removeCond = (i: number) => {
  const key = Object.keys(applied.value)[i]
  const next = { ...applied.value }
  delete next[key]
  applied.value = next
}
</script>

<template>
  <div class="tn-example">
    <div class="ex-section">
      <h3>TnQueryDrawer（高级搜索抽屉，页面只发事件不拼控件）</h3>
      <TnSearch
        :conditions="conditions"
        @advanced="advOpen = true"
        @reset="applied = {}"
        @remove-condition="removeCond"
      />
      <p class="ex-tip">已生效条件：{{ applied }}</p>
      <TnButton style="margin-top: 8px" @click="advOpen = true">直接打开抽屉</TnButton>

      <TnQueryDrawer
        v-model="advOpen"
        :fields="fields"
        :conditions="applied"
        @search="onSearch"
        @reset="applied = {}"
      />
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
