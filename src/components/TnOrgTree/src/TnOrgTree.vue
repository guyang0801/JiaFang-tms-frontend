<script lang="ts" setup>
// 左侧组织树公共块：单选导航树 + 关键字过滤 + 展开/收起工具行。
// 组织导航、部门导航等左树右表页面统一调用；页面禁手搓 el-tree 导航面板。
import { nextTick, ref, watch } from 'vue'
import type { PropType } from 'vue'
import { ElTree } from 'element-plus'
import { TnButton } from '@/components/TnButton'
import { TnInput } from '@/components/TnInput'

defineOptions({ name: 'TnOrgTree' })

type Key = string | number

const props = defineProps({
  data: { type: Array as PropType<any[]>, default: () => [] },
  // 单选导航键；页面层用 :selected-key + @update:selected-key，避免导航键混入契约字段
  selectedKey: { type: [String, Number] as PropType<Key | null>, default: null },
  nodeKey: { type: String, default: 'id' },
  labelKey: { type: String, default: 'name' },
  childrenKey: { type: String, default: 'children' },
  title: { type: String, default: '组织导航' },
  showSearch: { type: Boolean, default: true },
  showToolbar: { type: Boolean, default: true },
  defaultExpandAll: { type: Boolean, default: true },
  emptyText: { type: String, default: '暂无组织数据' }
})

const emit = defineEmits<{
  (e: 'update:selectedKey', v: Key): void
  (e: 'select', node: any): void
  (e: 'node-click', node: any): void
}>()

const treeRef = ref()
const keyword = ref('')

const treeProps = { label: props.labelKey, children: props.childrenKey }

const filterNode = (value: string, data: any) => {
  if (!value) return true
  return String(data?.[props.labelKey] || '').toLowerCase().includes(String(value).toLowerCase())
}

watch(keyword, (value) => {
  treeRef.value?.filter(value)
})

watch(
  () => props.selectedKey,
  async () => {
    await nextTick()
    treeRef.value?.setCurrentKey(props.selectedKey ?? null)
  },
  { immediate: true }
)

watch(
  () => props.data,
  async () => {
    await nextTick()
    treeRef.value?.setCurrentKey(props.selectedKey ?? null)
  }
)

const handleNodeClick = (node: any) => {
  const key = node?.[props.nodeKey]
  emit('update:selectedKey', key)
  emit('select', node)
  emit('node-click', node)
}

const setAllExpanded = (expanded: boolean) => {
  const nodesMap = treeRef.value?.store?.nodesMap || {}
  Object.values(nodesMap).forEach((node: any) => {
    node.expanded = expanded
  })
}

defineExpose({ setAllExpanded })
</script>

<template>
  <div class="tn-org-tree">
    <div class="tn-org-tree__head">
      <span class="tn-org-tree__title">{{ title }}</span>
      <TnButton v-if="showToolbar" variant="text" size="small" @click="setAllExpanded(true)">展开</TnButton>
      <TnButton v-if="showToolbar" variant="text" size="small" @click="setAllExpanded(false)">收起</TnButton>
    </div>

    <TnInput
      v-if="showSearch"
      v-model="keyword"
      class="tn-org-tree__search"
      clearable
      placeholder="搜索节点名称"
    />

    <ElTree
      ref="treeRef"
      class="tn-org-tree__tree"
      :data="data"
      :props="treeProps"
      :node-key="nodeKey"
      :default-expand-all="defaultExpandAll"
      :expand-on-click-node="false"
      :filter-node-method="filterNode"
      :empty-text="emptyText"
      highlight-current
      @node-click="handleNodeClick"
    >
      <template #default="{ data: node }">
        <span class="tn-org-tree__node" :title="node[labelKey]">
          <span class="tn-org-tree__label">{{ node[labelKey] }}</span>
          <span v-if="node.children?.length" class="tn-org-tree__count">{{ node.children.length }}</span>
        </span>
      </template>
    </ElTree>
  </div>
</template>

<style scoped lang="scss">
.tn-org-tree {
  display: flex;
  height: 100%;
  flex-direction: column;
  min-width: 0;
}

.tn-org-tree__head {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 10px;
}

.tn-org-tree__title {
  flex: 1;
  color: var(--tn-900);
  font-size: var(--fs-body);
  font-weight: 600;
}

.tn-org-tree__search {
  margin-bottom: 10px;
}

.tn-org-tree__tree {
  flex: 1;
  overflow: auto;

  :deep(.el-tree-node__label) {
    overflow: hidden;
    color: var(--tn-800);
    font-size: var(--tn-fs-ctl, 13px);
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.tn-org-tree__node {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-width: 0;
  max-width: 100%;
}

.tn-org-tree__label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.tn-org-tree__count {
  flex: none;
  padding: 0 5px;
  border-radius: var(--tn-radius-sm);
  background: var(--tn-100);
  color: var(--tn-600);
  font-size: var(--fs-count, 11px);
  line-height: 16px;
}
</style>
