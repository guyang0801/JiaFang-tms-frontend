<script lang="ts" setup>
// TnOrgTree 示例：左树导航、名称过滤、展开/收起与单选联动
import { ref } from 'vue'
import { TnOrgTree } from '@/components/TnOrgTree'

defineOptions({ name: 'TnOrgTreeExample' })

const selectedNodeKey = ref<string | number | null>(1)
const selectedName = ref('集团总部')

const treeData = [
  {
    id: 1,
    name: '集团总部',
    children: [
      { id: 11, name: '华东事业部', children: [{ id: 111, name: '上海分公司', children: [] }] },
      { id: 12, name: '华南事业部', children: [{ id: 121, name: '广州分公司', children: [] }] }
    ]
  },
  { id: 2, name: '天津分公司', children: [] }
]

const handleSelect = (node: any) => {
  selectedName.value = node?.name || '-'
}
</script>

<template>
  <div class="example-tree-panel">
    <TnOrgTree
      :data="treeData"
      :selected-key="selectedNodeKey"
      title="组织导航"
      empty-text="示例组织为空"
      @update:selected-key="selectedNodeKey = $event"
      @select="handleSelect"
    />
    <div class="example-tree-result">当前节点：{{ selectedName }}（{{ selectedNodeKey ?? '-' }}）</div>
  </div>
</template>

<style scoped lang="scss">
.example-tree-panel {
  width: 280px;
  min-height: 240px;
  padding: 12px;
  border: 1px solid var(--tn-200);
  border-radius: var(--tn-radius-md);
  background: var(--tn-0);
}

.example-tree-result {
  margin-top: 10px;
  color: var(--tn-600);
  font-size: var(--fs-aux);
}
</style>
