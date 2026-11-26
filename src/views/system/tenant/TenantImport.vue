<script lang="ts" setup>
// 租户导入与任务中心：公共块 TnImportDrawer 的业务配置层（列定义/校验规则/文案由页面注入）
import { ref } from 'vue'
import { TnImportDrawer } from '@/components/TnImportDrawer'

defineOptions({ name: 'SystemTenantImport' })

defineProps<{
  downloadTask?: (id: string) => Promise<void> | void
}>()

const templateColumns = ['租户编码', '租户名称', '联系人', '联系手机', '租户套餐', '账号额度', '过期时间', '备注']

const validationRules = [
  { column: '租户编码', rule: '必填，全局唯一，格式 JH-XX-NNN；重复行单独拒绝' },
  { column: '租户名称', rule: '必填，唯一' },
  { column: '联系人', rule: '必填' },
  { column: '联系手机', rule: '必填，11 位数字' },
  { column: '租户套餐', rule: '必填，仅「分公司套餐 / 集团总部套餐」' },
  { column: '账号额度', rule: '选填，非负整数，默认 500' },
  { column: '过期时间', rule: '选填，YYYY-MM-DD，默认 2099-12-31' },
  { column: '备注', rule: '选填，不超过 200 字' }
]

const requirements = [
  '请先下载模板，列顺序不可调整、不可增删列；',
  '租户编码用集团内部分公司编号（如 JH-TJ-001），删除后不回收；',
  '手机号用于接收「初始密码 + 租户编码」短信，须为 11 位。'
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
    title="导入租户"
    import-tab-label="导入租户"
    description="批量开户：一行一个分公司租户。系统按行校验，失败行单独拒绝并给出原因，不整批失败；导入成功的租户状态为「待启用」，平台租户不可导入/覆盖。"
    :requirements="requirements"
    :template-columns="templateColumns"
    template-sample="JH-TJ-001,天津分公司,张三,13800000001,分公司套餐,500,2099-12-31,"
    template-file-name="租户导入模板.csv"
    :validation-rules="validationRules"
    accept=".csv,.xlsx"
    :submit-import="submitImport"
    :download-task="downloadTask"
  />
</template>
