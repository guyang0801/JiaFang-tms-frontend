<script lang="ts" setup>
import { ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnDetailDrawer } from '@/components/TnDetailDrawer'
import type { TnDetailTab } from '@/components/TnDetailDrawer'

defineOptions({ name: 'TnDetailDrawerExample' })

const visible = ref(false)
const activeTab = ref('permission')
const tabs: TnDetailTab[] = [
  { name: 'permission', label: '功能权限' },
  { name: 'dataScope', label: '数据权限' },
  { name: 'members', label: '成员' },
  { name: 'logs', label: '操作日志' }
]
</script>

<template>
  <TnButton variant="soft" @click="visible = true">打开详情抽屉（多页签）</TnButton>
  <TnDetailDrawer
    v-model="visible"
    title="角色详情"
    name="调度员"
    status-text="启用"
    status-tone="success"
    :tabs="tabs"
    v-model:active-tab="activeTab"
  >
    <template #main>
      <div style="color: var(--tn-800); line-height: 1.8">
        主要信息区：页面通过 `#main` 注入基本信息，不写详情头、卡片边框和分隔线。
      </div>
    </template>
    <template #tab-permission>
      <p style="margin: 0; color: var(--tn-600)">功能权限：只读权限树（TnPermissionTree readonly）。</p>
    </template>
    <template #tab-dataScope>
      <p style="margin: 0; color: var(--tn-600)">数据权限：数据范围文案 + 只读部门树。</p>
    </template>
    <template #tab-members>
      <p style="margin: 0; color: var(--tn-600)">成员：纯只读成员列表。</p>
    </template>
    <template #tab-logs>
      <p style="margin: 0; color: var(--tn-600)">操作日志：配置变更时间线。</p>
    </template>
  </TnDetailDrawer>
</template>
