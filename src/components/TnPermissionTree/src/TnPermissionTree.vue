<script lang="ts" setup>
// 权限树公共块：checkbox 树 + 父子联动 + 半选态 + 全选/全不选/展开/收起工具行。
// 角色菜单权限（三级树，按钮为树节点）与数据权限指定部门树统一调用；页面禁手搓 el-tree。
import { computed, nextTick, ref, watch } from 'vue'
import type { PropType } from 'vue'
import { ElTree } from 'element-plus'
import { TnButton } from '@/components/TnButton'

defineOptions({ name: 'TnPermissionTree' })

type Key = string | number

const props = defineProps({
  data: { type: Array as PropType<any[]>, default: () => [] },
  // v-model：已勾选 key + 半选父级 key（即提交给后端的完整 menuIds / dataScopeDeptIds）
  modelValue: { type: Array as PropType<Key[]>, default: () => [] },
  nodeKey: { type: String, default: 'id' },
  labelKey: { type: String, default: 'name' },
  childrenKey: { type: String, default: 'children' },
  readonly: { type: Boolean, default: false },
  showToolbar: { type: Boolean, default: true },
  defaultExpandAll: { type: Boolean, default: false },
  emptyText: { type: String, default: '暂无权限数据' }
})

const emit = defineEmits<{
  (e: 'update:modelValue', v: Key[]): void
  (e: 'change', v: Key[]): void
}>()

const treeRef = ref()

// 初始回显只交「叶子全部已选」的节点给 ElTree，半选父级由树自动计算，
// 避免把半选父级当全选勾进去导致级联误勾未授权子节点。
function canRestore(node: any, keys: Set<Key>): boolean {
  const children: any[] = node[props.childrenKey] || []
  if (!children.length) return keys.has(node[props.nodeKey])
  return children.every((child) => canRestore(child, keys))
}

const displayCheckedKeys = computed<Key[]>(() => {
  const keys = new Set(props.modelValue || [])
  const result: Key[] = []
  const walk = (nodes: any[]) => {
    for (const node of nodes || []) {
      if (canRestore(node, keys)) result.push(node[props.nodeKey])
      walk(node[props.childrenKey] || [])
    }
  }
  walk(props.data || [])
  return result
})

function emitValue() {
  const checked: Key[] = treeRef.value?.getCheckedKeys() || []
  const half: Key[] = treeRef.value?.getHalfCheckedKeys() || []
  const all = [...checked, ...half]
  emit('update:modelValue', all)
  emit('change', all)
}

function handleCheck() {
  emitValue()
}

function walkKeys(nodes: any[], out: Key[]) {
  for (const node of nodes || []) {
    out.push(node[props.nodeKey])
    walkKeys(node[props.childrenKey] || [], out)
  }
}

function checkAll() {
  const all: Key[] = []
  walkKeys(props.data || [], all)
  treeRef.value?.setCheckedKeys(all)
  emitValue()
}

function clearAll() {
  treeRef.value?.setCheckedKeys([])
  emitValue()
}

function setAllExpanded(expanded: boolean) {
  const nodesMap = treeRef.value?.store?.nodesMap || {}
  Object.values(nodesMap).forEach((node: any) => {
    node.expanded = expanded
  })
}

watch(
  () => [props.modelValue, props.data] as const,
  async () => {
    await nextTick()
    if (!treeRef.value || !(props.data || []).length) return
    const want = displayCheckedKeys.value
    const current: Key[] = treeRef.value.getCheckedKeys() || []
    const same = want.length === current.length && want.every((k) => current.includes(k))
    if (!same) treeRef.value.setCheckedKeys(want)
  },
  { immediate: true }
)

defineExpose({
  checkAll,
  clearAll,
  setAllExpanded,
  getCheckedKeys: (): Key[] => treeRef.value?.getCheckedKeys() || [],
  getHalfCheckedKeys: (): Key[] => treeRef.value?.getHalfCheckedKeys() || []
})
</script>

<template>
  <div class="tn-permission-tree">
    <div v-if="showToolbar && !readonly" class="tn-permission-tree__toolbar">
      <TnButton variant="text" size="small" @click="checkAll">全选</TnButton>
      <TnButton variant="text" size="small" @click="clearAll">全不选</TnButton>
      <TnButton variant="text" size="small" @click="setAllExpanded(true)">展开全部</TnButton>
      <TnButton variant="text" size="small" @click="setAllExpanded(false)">收起全部</TnButton>
    </div>
    <ElTree
      ref="treeRef"
      class="tn-permission-tree__tree"
      :data="data"
      :props="{ label: labelKey, children: childrenKey, disabled: () => readonly }"
      :node-key="nodeKey"
      show-checkbox
      :check-strictly="false"
      :default-expand-all="defaultExpandAll"
      :default-checked-keys="displayCheckedKeys"
      :empty-text="emptyText"
      @check="handleCheck"
    />
  </div>
</template>

<style scoped lang="scss">
.tn-permission-tree__toolbar {
  display: flex;
  gap: 8px;
  margin-bottom: 8px;
}

.tn-permission-tree__tree {
  :deep(.el-tree-node__label) {
    font-size: var(--tn-fs-ctl, 13px);
    color: var(--tn-800);
  }
}
</style>
