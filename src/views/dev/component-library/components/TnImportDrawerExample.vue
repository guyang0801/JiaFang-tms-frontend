<script lang="ts" setup>
import { TnImportDrawer } from '@/components/TnImportDrawer'

defineOptions({ name: 'TnImportDrawerExample' })
</script>

<template>
  <TnImportDrawer
    title="导入示例"
    :template-columns="['编码', '名称']"
    :validation-rules="[{ column: '编码', rule: '必填且唯一' }]"
    :download-task="(id) => console.log('download', id)"
  />
</template>
