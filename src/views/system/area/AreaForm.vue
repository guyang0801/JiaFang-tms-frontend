<script lang="ts" setup>
// 行政区划 · IP 查询弹窗（DEC-AREA-002 保留）：登记件 TnDialog + TnForm + TnInput
// 必填校验挂 TnForm 带 prop 的表单项（v2.19 登录页教训：rules 经 fields[].rules 注入，
// 必填星号唯一来源 = rules；校验失败 validate() 会 reject，必须 catch，避免 unhandled rejection）
import { reactive, ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnDialog } from '@/components/TnDialog'
import { TnForm } from '@/components/TnForm'
import { TnInput } from '@/components/TnInput'
import * as AreaApi from '@/api/system/area'

defineOptions({ name: 'SystemAreaForm' })

const message = useMessage() // 消息弹窗

const dialogVisible = ref(false) // 弹窗的是否展示
const formLoading = ref(false) // 提交中的加载态：确定按钮禁用
const formData = reactive({
  ip: '',
  result: ''
})

// 必填星号唯一来源 = rules（DESIGN §五，单一来源字面量 formRules）；TnForm 以 fields[].key 注册带 prop 的 ElFormItem
const fields = [
  { key: 'ip', label: 'IP' },
  { key: 'result', label: '地址' }
]

const formRules = {
  ip: [{ required: true, message: 'IP 地址不能为空', trigger: 'blur' }]
}

const formRef = ref() // TnForm Ref

/** 打开弹窗 */
const open = async () => {
  dialogVisible.value = true
  resetForm()
}
defineExpose({ open }) // 提供 open 方法，用于打开弹窗

/** 提交查询 */
const submitForm = async () => {
  // 校验表单（校验失败 validate() 会 reject，必须 catch——BUG-AREA-001 修复口径）
  if (!formRef) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  // 发起查询
  formLoading.value = true
  try {
    formData.result = await AreaApi.getAreaByIp(formData.ip!.trim())
    message.success('查询成功')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
const resetForm = () => {
  formData.ip = ''
  formData.result = ''
  formRef.value?.resetFields()
}
</script>

<template>
  <TnDialog
    :model-value="dialogVisible"
    title="IP 查询"
    width="460px"
    @update:model-value="dialogVisible = $event"
  >
    <TnForm
      ref="formRef"
      :model="formData"
      :fields="fields"
      :rules="formRules"
      :column-count="1"
      label-position="top"
      data-gate="areaIpQuery"
    >
      <template #ip>
        <TnInput v-model="formData.ip" placeholder="请输入 IP 地址" data-token="ip" />
      </template>
      <template #result>
        <TnInput v-model="formData.result" placeholder="展示查询 IP 结果" readonly data-token="result" />
      </template>
    </TnForm>
    <template #footer>
      <div class="area-dialog-foot">
        <TnButton @click="dialogVisible = false">取 消</TnButton>
        <TnButton :disabled="formLoading" variant="primary" @click="submitForm">确 定</TnButton>
      </div>
    </template>
  </TnDialog>
</template>

<style scoped lang="scss">
.area-dialog-foot {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}
</style>
