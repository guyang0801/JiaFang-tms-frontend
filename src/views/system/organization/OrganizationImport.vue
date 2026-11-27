<script lang="ts" setup>
// 组织导入与任务中心：公共块 TnImportDrawer 的业务配置层（列定义/校验规则/文案由页面注入）
// 导出任务也由 TnImportDrawer 的任务 Tab 展示，页面不手搓任务中心。
import { ref } from 'vue'
import { TnImportDrawer } from '@/components/TnImportDrawer'
import * as OrganizationApi from '@/api/system/organization'
import download from '@/utils/download'

defineOptions({ name: 'SystemOrganizationImport' })

const props = defineProps<{
  downloadTask?: (id: string) => Promise<void> | void
}>()

const emit = defineEmits(['success'])

const templateColumns = [
  '父节点编码',
  '组织名称',
  '组织编码',
  '排序',
  '状态',
  '负责人',
  '备注'
]

const validationRules = [
  { column: '父节点编码', rule: '必填（导入根组织之外的组织均需父节点编码），须属于当前租户；跨租户父节点按行拒绝并写审计' },
  { column: '组织名称', rule: '必填，同级唯一；同级重名按行拒绝' },
  { column: '组织编码', rule: '选填，当前租户内唯一；重复按行拒绝' },
  { column: '排序', rule: '选填，非负整数，默认 1' },
  { column: '状态', rule: '选填，1 启用 / 2 停用；导入默认启用' },
  { column: '负责人', rule: '选填' },
  { column: '备注', rule: '选填，不超过 200 字' },
  { column: '层级深度', rule: '由父节点链计算，根组织为 0 级、根下最多 5 级；超限按行拒绝' }
]

const requirements = [
  '请先下载模板，7 列顺序不可调整、不可增删；',
  '仅可导入当前租户组织树，父节点编码跨租户一律拒绝；',
  '树顶为系统预置的 0 级根组织，其余组织均在根下衍生，根下最多五级。'
]

const message = useMessage()

const submitImport = async (file: File) => {
  const formData = new FormData()
  formData.append('file', file)
  const result: any = await OrganizationApi.importOrganization(formData)
  const data = result?.data || result || {}
  const successCount = Number(data.successCount ?? 0)
  const failures: OrganizationApi.OrganizationImportFailureRow[] = data.failureRows ?? []
  if (failures.length > 0) {
    message.warning(`导入完成：成功 ${successCount} 条，失败 ${failures.length} 条，可在任务中心下载失败明细`)
    importRef.value?.addTask({
      id: `import-failure-${Date.now()}`,
      type: '导入',
      name: file.name,
      status: '失败',
      tone: 'danger',
      summary: `成功 ${successCount} 条 / 失败 ${failures.length} 条`,
      time: new Date().toLocaleString('zh-CN', { hour12: false }),
      downloadLabel: '失败明细',
      download: async () => {
        const blob = await OrganizationApi.exportImportFailure(failures)
        download.excel(blob, '组织导入失败明细.xlsx')
      }
    })
  } else {
    message.success(`导入完成：成功 ${successCount} 条`)
  }
  emit('success')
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
    title="导入组织"
    import-tab-label="导入组织"
    description="批量初始化当前租户的组织树。系统按行校验，失败行单独拒绝并给出原因，不整批失败；导入成功的组织状态为启用。"
    :requirements="requirements"
    :template-columns="templateColumns"
    template-sample="ORG-001,华东大区,大区,ORG-010,1,1,张三,"
    template-file-name="组织管理导入模板.csv"
    :validation-rules="validationRules"
    accept=".csv,.xlsx"
    :submit-import="submitImport"
    :download-task="props.downloadTask"
    data-gate="orgImport"
    data-covers="orgExport"
  />
</template>
