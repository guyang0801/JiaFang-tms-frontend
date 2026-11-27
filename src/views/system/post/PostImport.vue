<script lang="ts" setup>
// 岗位导入与任务中心：公共块 TnImportDrawer 的业务配置层（列定义/校验规则/文案由页面注入）
import { ref } from 'vue'
import { TnImportDrawer } from '@/components/TnImportDrawer'

defineOptions({ name: 'SystemPostImport' })

defineProps<{
  downloadTask?: (id: string) => Promise<void> | void
}>()

const templateColumns = ['岗位名称', '岗位编码', '岗位顺序', '状态', '备注']

const validationRules = [
  { column: '岗位名称', rule: '必填，本租户内唯一' },
  { column: '岗位编码', rule: '必填，本租户内唯一' },
  { column: '岗位顺序', rule: '选填，非负整数，默认 0' },
  { column: '状态', rule: '必填，仅「启用 / 停用」' },
  { column: '备注', rule: '选填，不超过 200 字' }
]

const requirements = [
  '请先下载模板，列顺序不可调整、不可增删列；',
  '岗位按租户独立维护，同名同码在不同租户下允许；',
  '停用状态导入后，该岗位不可被新用户关联。'
]

const submitImport = async (file: File) => {
  // 原型态：文件已接收并进入任务中心；S5 接真实导入接口后替换这里
  void file
}

const importRef = ref<InstanceType<typeof TnImportDrawer> | null>(null)

defineExpose({
  open: (tab: 'import' | 'task' = 'import') => importRef.value?.open(tab),
  addTask: (task: any) => importRef.value?.addTask(task)
})
</script>

<template>
  <TnImportDrawer
    ref="importRef"
    title="导入岗位"
    import-tab-label="导入岗位"
    description="批量建档：一行一个岗位。系统按行校验，失败行单独拒绝并给出原因，不整批失败。"
    :requirements="requirements"
    :template-columns="templateColumns"
    template-sample="项目经理,PM-001,0,启用,负责项目整体推进"
    template-file-name="岗位导入模板.csv"
    :validation-rules="validationRules"
    accept=".csv,.xlsx"
    :submit-import="submitImport"
    :download-task="downloadTask"
  />
</template>
