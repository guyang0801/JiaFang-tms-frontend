<script lang="ts" setup>
// 用户批量开号 + 任务中心：公共块 TnImportDrawer 的业务配置层（列定义/校验规则/文案由页面注入）
// PRD §4/§5：至少 100 个号一次导入，逐行校验、失败行给原因；导出任务也在本抽屉任务页签展示
import { ref } from 'vue'
import { TnImportDrawer } from '@/components/TnImportDrawer'

defineOptions({ name: 'SystemUserImportTn' })

defineProps<{
  downloadTask?: (id: string) => Promise<void> | void
}>()

const templateColumns = ['账号', '姓名', '手机号', '所属组织', '岗位', '到期日']

const validationRules = [
  { column: '账号', rule: '必填，租户内唯一，建后不可改' },
  { column: '姓名', rule: '必填' },
  { column: '手机号', rule: '必填，11 位数字' },
  { column: '所属组织', rule: '选填，须为已存在的组织节点' },
  { column: '岗位', rule: '选填，多个岗位用英文逗号分隔' },
  { column: '到期日', rule: '选填，YYYY-MM-DD，默认 2099-12-31' }
]

const requirements = [
  '请先下载模板，列顺序不可调整、不可增删列；',
  '账号在租户内唯一，删除后不回收；',
  '导入账号状态为启用，初始密码沿用全局配置，不发送通知；',
  '未选角色的账号可建号，但暂无功能权限，可在编辑抽屉中补挂。'
]

const submitImport = async (file: File) => {
  // 原型态：文件已接收；S5 接真实导入接口后替换这里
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
    title="批量开号"
    import-tab-label="导入账号"
    description="一行一个内部员工账号。系统按行校验，失败行单独拒绝并给出原因，不整批失败；导入成功账号状态为启用，初始密码沿用全局配置。"
    :requirements="requirements"
    :template-columns="templateColumns"
    template-sample="zhangsan,张三,13800000001,天津分公司,调度员,2099-12-31"
    template-file-name="用户导入模板.csv"
    :validation-rules="validationRules"
    accept=".csv,.xlsx"
    :submit-import="submitImport"
    :download-task="downloadTask"
    data-gate="userImport"
  />
</template>
