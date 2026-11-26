<script lang="ts" setup>
import { ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnDetailDrawer } from '@/components/TnDetailDrawer'
import type { TnDetailTab } from '@/components/TnDetailDrawer'

defineOptions({ name: 'TnDetailDrawerExample' })

const visible = ref(false)
const activeTab = ref('logs')
const tabs: TnDetailTab[] = [{ name: 'logs', label: '操作记录' }]
</script>

<template>
  <TnButton variant="soft" @click="visible = true">打开详情抽屉</TnButton>
  <TnDetailDrawer
    v-model="visible"
    title="租户详情"
    name="天津01运输分公司"
    status-text="启用"
    status-tone="success"
    :tabs="tabs"
    v-model:active-tab="activeTab"
  >
    <template #main>
      <div style="color: var(--tn-800); line-height: 1.8">
        主要信息区：页面通过 `#main` 注入租户信息与租户配置，不写详情头、卡片边框和分隔线。
      </div>
    </template>
    <template #tab-logs>
      <p style="margin: 0; color: var(--tn-600)">操作记录 tab 内容。</p>
    </template>
  </TnDetailDrawer>
</template>
