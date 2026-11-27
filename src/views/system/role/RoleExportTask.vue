<script lang="ts" setup>
// 角色导出任务中心：公共块 TnImportDrawer 的任务中心 Tab（本期不做导入，导入 Tab 不开放）
// 2026-11-26 前端铁律：导出走任务中心异步生成 .xlsx，完成后在本页下载
import { ref } from 'vue'
import { TnImportDrawer } from '@/components/TnImportDrawer'

defineOptions({ name: 'SystemRoleExportTask' })

defineProps<{
  downloadTask?: (id: string) => Promise<void> | void
}>()

const noopImport = async () => {}

const templateColumns = ['角色名称', '角色标识', '角色类型', '显示顺序', '状态', '备注', '创建时间']

const exportRef = ref<InstanceType<typeof TnImportDrawer> | null>(null)

defineExpose({
  open: () => exportRef.value?.open('task'),
  addTask: (task: any) => exportRef.value?.addTask(task)
})
</script>

<template>
  <TnImportDrawer
    ref="exportRef"
    title="导出任务"
    import-tab-label="导出任务"
    description="角色列表导出走任务中心异步生成 .xlsx，按当前筛选条件导出并记审计；完成后在本页下载。"
    :requirements="['导出为异步任务，提交后可在任务中心查看进度并下载；', '导出范围跟随列表当前筛选条件；', '导出动作记入审计日志。']"
    :template-columns="templateColumns"
    template-file-name="角色导出.csv"
    :validation-rules="[]"
    :submit-import="noopImport"
    :download-task="downloadTask"
  />
</template>
