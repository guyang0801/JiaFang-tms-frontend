<script lang="ts" setup>
import { ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnDropdown } from '@/components/TnDropdown'

defineOptions({ name: 'TnDropdownExample' })

const lastCommand = ref('')

const options = [
  { key: 'members', label: '成员' },
  { key: 'toggle', label: '停用' },
  { key: 'delete', label: '删除', danger: true }
]

function onCommand(key: string) {
  lastCommand.value = key
}
</script>

<template>
  <div style="display: flex; align-items: center; gap: 16px">
    <TnDropdown label="更多" :options="options" @command="onCommand" />
    <span style="color: var(--tn-600)">最近命令：{{ lastCommand || '（无）' }}</span>
    <TnButton variant="soft" size="small">前 3 个直显按钮</TnButton>
  </div>
</template>
