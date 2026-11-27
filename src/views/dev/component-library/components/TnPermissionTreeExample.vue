<script lang="ts" setup>
import { ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnPermissionTree } from '@/components/TnPermissionTree'

defineOptions({ name: 'TnPermissionTreeExample' })

const menuIds = ref<number[]>([102, 1012])
const menuTree = ref([
  {
    id: 1,
    name: '系统管理',
    children: [
      {
        id: 100,
        name: '用户管理',
        children: [
          { id: 1001, name: '用户查询' },
          { id: 1002, name: '用户新增' }
        ]
      },
      {
        id: 101,
        name: '角色管理',
        children: [
          { id: 1011, name: '角色查询' },
          { id: 1012, name: '角色新增' },
          { id: 1013, name: '角色删除' }
        ]
      },
      { id: 102, name: '租户管理', children: [] }
    ]
  }
])
</script>

<template>
  <div style="display: flex; flex-direction: column; gap: 12px">
    <TnPermissionTree v-model="menuIds" :data="menuTree" />
    <div style="display: flex; gap: 8px; align-items: center">
      <TnButton variant="soft" size="small" @click="menuIds = [100, 1001]">模拟半选回显</TnButton>
      <span style="color: var(--tn-600)">当前 menuIds（含半选父级）：{{ menuIds.join(', ') || '（空）' }}</span>
    </div>
  </div>
</template>
