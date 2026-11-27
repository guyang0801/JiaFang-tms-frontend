<script lang="ts" setup>
import { ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnUserPicker } from '@/components/TnUserPicker'
import type { UserVO } from '@/api/system/user'

defineOptions({ name: 'TnUserPickerExample' })

const userPickerRef = ref()
const picked = ref<UserVO[]>([])

function openPicker() {
  userPickerRef.value.open([], [1])
}

function handlePicked(rows: UserVO[]) {
  picked.value = rows
}
</script>

<template>
  <div style="display: flex; flex-direction: column; gap: 12px">
    <TnButton variant="soft" @click="openPicker">打开用户选择器</TnButton>
    <div style="color: var(--tn-600)">
      已选：{{ picked.length ? picked.map((row) => row.nickname || row.username).join('、') : '（无）' }}
    </div>
    <TnUserPicker ref="userPickerRef" title="批量添加成员" multiple @selected="handlePicked" />
  </div>
</template>
