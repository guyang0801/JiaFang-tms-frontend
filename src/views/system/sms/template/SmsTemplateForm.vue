<script lang="ts" setup>
// 短信模板新增/编辑抽屉（产品需求-消息中心 V1.2 DEC-MSG-005：名称、编码、渠道、类型、渠道模板编号、内容、状态、备注）
// 占位符参数清单保存时从 content 自动解析（原生口径），只读展示
// 必填校验唯一来源是 formRules；字段必须带 prop 注册，否则 validate() 空转（登录页 S6 事故口径）
import { computed, reactive, ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnDialog } from '@/components/TnDialog'
import { TnDrawer } from '@/components/TnDrawer'
import { TnForm } from '@/components/TnForm'
import { TnFormSection } from '@/components/TnFormSection'
import { TnInput } from '@/components/TnInput'
import { TnSelect } from '@/components/TnSelect'
import * as SmsTemplateApi from '@/api/system/sms/smsTemplate'
import { useDirtyCheck } from '@/hooks/web/useDirtyCheck'
import { commonStatusOptions } from '@/constants/commonStatus'

defineOptions({ name: 'SystemSmsTemplateForm' })

const props = defineProps<{
  channelOptions?: { label: string; value: number }[]
}>()

const message = useMessage()
const emit = defineEmits(['success'])

const visible = ref(false)
const submitting = ref(false)
const formType = ref<'create' | 'update'>('create')

const smsTypeOptions = [
  { label: '验证码', value: 1 },
  { label: '通知', value: 2 },
  { label: '营销', value: 3 }
]

const defaultForm = () => ({
  id: undefined as number | undefined,
  name: '',
  code: '',
  channelId: undefined as number | undefined,
  content: '',
  type: 2,
  status: 0,
  apiTemplateId: '',
  remark: ''
})

const form = reactive<any>(defaultForm())
const dirty = useDirtyCheck(() => form)

const isEdit = computed(() => formType.value === 'update')
const dialogTitle = computed(() => (isEdit.value ? '编辑模板' : '新增模板'))

// 契约 required=true：模板名称 / 模板编码 / 短信渠道 / 模板内容 / 短信类型 / 渠道模板编号 / 状态
const formRules = reactive({
  name: [{ required: true, message: '请输入模板名称', trigger: 'blur' }],
  code: [{ required: true, message: '请输入模板编码', trigger: 'blur' }],
  channelId: [{ required: true, message: '请选择短信渠道', trigger: 'change' }],
  type: [{ required: true, message: '请选择短信类型', trigger: 'change' }],
  status: [{ required: true, message: '请选择状态', trigger: 'change' }],
  apiTemplateId: [{ required: true, message: '请输入渠道模板编号', trigger: 'blur' }],
  content: [{ required: true, message: '请输入模板内容', trigger: 'blur' }]
})

const formFields = [
  { key: 'name', label: '模板名称', help: '列表与发送选择器里识别模板，如 运单异常预警' },
  { key: 'code', label: '模板编码', help: '业务模块发送调用键，全局唯一、创建后不可改' },
  { key: 'channelId', label: '短信渠道', help: '实际发短信的三方渠道，发送时按渠道透传' },
  { key: 'type', label: '短信类型' },
  { key: 'status', label: '状态' },
  { key: 'apiTemplateId', label: '渠道模板编号', help: '三方短信服务商侧的模板编号，发送时透传' },
  { key: 'content', label: '模板内容', span: 2, help: '支持 {xxx} 占位符，发送时按参数渲染' },
  { key: 'remark', label: '备注', span: 2, help: '选填，说明模板用途' }
] as any[]

// 占位符参数清单：从 content 自动解析（原生口径，不手填）
const parsedParams = computed<string[]>(() =>
  [...String(form.content || '').matchAll(/\{(\w+)\}/g)].map((m) => m[1])
)

const formRef = ref()

/** 打开抽屉：create 新增 / update 编辑 */
const open = (type: 'create' | 'update', row?: any) => {
  formType.value = type
  Object.assign(form, defaultForm())
  if (type === 'update' && row) {
    Object.assign(form, {
      id: row.id,
      name: row.name,
      code: row.code,
      channelId: row.channelId,
      content: row.content,
      type: row.type,
      status: row.status,
      apiTemplateId: row.apiTemplateId,
      remark: row.remark || ''
    })
  }
  dirty.snapshot()
  visible.value = true
}
defineExpose({ open })

/* ---------- 脏检查二次确认：未保存离开拦截，统一走 useDirtyCheck.guard ---------- */
const confirmVisible = ref(false)
let resolveLeave: ((ok: boolean) => void) | null = null

const requestClose = async (done?: () => void) => {
  const ok = await dirty.guard(
    () =>
      new Promise<boolean>((resolve) => {
        resolveLeave = resolve
        confirmVisible.value = true
      })
  )
  if (!ok) return
  done?.()
  if (!done) visible.value = false
  dirty.clear()
}

const confirmLeave = () => {
  confirmVisible.value = false
  resolveLeave?.(true)
  resolveLeave = null
}

const cancelLeave = () => {
  confirmVisible.value = false
  resolveLeave?.(false)
  resolveLeave = null
}

/* ---------- 提交 ---------- */
const submit = async () => {
  const ok = await formRef.value?.validate().catch(() => false)
  if (!ok) return
  submitting.value = true
  try {
    if (isEdit.value) {
      await SmsTemplateApi.updateSmsTemplate(form as any)
      message.success('模板已更新')
    } else {
      await SmsTemplateApi.createSmsTemplate(form as any)
      message.success('模板已创建')
    }
    dirty.snapshot()
    visible.value = false
    emit('success')
  } catch {
    // 请求层已统一提示，页面不重复弹
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <TnDrawer
    :model-value="visible"
    :title="dialogTitle"
    size="720px"
    :before-close="requestClose"
    @update:modelValue="visible = $event"
  >
    <div class="form-body">
      <div class="form-intro">
        <span class="form-intro-mark">i</span>
        <p>模板编码是业务模块发送调用的引用键，全局唯一、创建后不可改；内容中的 {xxx} 占位符发送时按参数渲染，渠道模板编号随发送透传三方渠道。</p>
      </div>

      <TnFormSection title="模板信息" description="名称、编码、渠道与状态" index="01">
        <TnForm
          ref="formRef"
          :model="form"
          :rules="formRules"
          :fields="formFields"
          :column-count="2"
          label-position="top"
        >
          <template #name>
            <div class="form-field" data-token="name">
              <TnInput v-model="form.name" :maxlength="50" show-word-limit placeholder="请输入模板名称" clearable />
            </div>
          </template>
          <template #code>
            <div class="form-field" data-token="code">
              <TnInput
                v-model="form.code"
                :maxlength="64"
                show-word-limit
                :disabled="isEdit"
                placeholder="请输入模板编码"
                clearable
              />
            </div>
          </template>
          <template #channelId>
            <div class="form-field" data-token="channelId">
              <TnSelect
                v-model="form.channelId"
                :options="props.channelOptions || []"
                placeholder="请选择短信渠道"
              />
            </div>
          </template>
          <template #type>
            <div class="form-field" data-token="type">
              <TnSelect v-model="form.type" :options="smsTypeOptions" placeholder="请选择短信类型" />
            </div>
          </template>
          <template #status>
            <div class="form-field" data-token="status">
              <TnSelect v-model="form.status" :options="commonStatusOptions" placeholder="请选择状态" />
            </div>
          </template>
          <template #apiTemplateId>
            <div class="form-field" data-token="apiTemplateId">
              <TnInput
                v-model="form.apiTemplateId"
                :maxlength="64"
                show-word-limit
                placeholder="请输入渠道侧模板编号"
                clearable
              />
            </div>
          </template>
          <template #content>
            <div class="form-field" data-token="content">
              <TnInput
                v-model="form.content"
                type="textarea"
                :rows="4"
                :maxlength="500"
                show-word-limit
                placeholder="请输入模板内容，占位符用 {xxx} 形式"
              />
            </div>
          </template>
          <template #remark>
            <div class="form-field" data-token="remark">
              <TnInput
                v-model="form.remark"
                type="textarea"
                :rows="2"
                :maxlength="200"
                show-word-limit
                placeholder="选填，不超过 200 字"
              />
            </div>
          </template>
        </TnForm>
      </TnFormSection>

      <TnFormSection title="占位符参数" description="保存时从模板内容自动解析，发送前校验必传" index="02">
        <div class="form-field" data-token="params">
          <div v-if="parsedParams.length" class="param-list">
            <span v-for="p in parsedParams" :key="p" class="param-item">{{ p }}</span>
          </div>
          <p v-else class="param-empty">模板内容暂无 {xxx} 占位符，发送时无需传参数。</p>
        </div>
      </TnFormSection>
    </div>

    <template #footer>
      <div class="drawer-foot">
        <span class="foot-tip">带 <i>*</i> 为必填项</span>
        <div class="foot-actions">
          <TnButton @click="requestClose()">取 消</TnButton>
          <TnButton variant="primary" :loading="submitting" @click="submit">
            {{ submitting ? '提交中…' : '确 定' }}
          </TnButton>
        </div>
      </div>
    </template>
  </TnDrawer>

  <TnDialog
    :model-value="confirmVisible"
    title="放弃未保存的修改？"
    width="420px"
    @update:modelValue="confirmVisible = $event"
  >
    <p class="confirm-text">当前表单有未保存的内容，关闭后本次修改将丢失。</p>
    <template #footer>
      <TnButton @click="cancelLeave">继续编辑</TnButton>
      <TnButton variant="danger" @click="confirmLeave">放弃修改</TnButton>
    </template>
  </TnDialog>
</template>

<style scoped lang="scss">
.form-body {
  padding-bottom: 4px;
}

.form-intro {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 14px;
  padding: 9px 12px;
  border: 1px solid var(--pill-info-bd);
  border-radius: var(--tn-radius-md);
  background: var(--pill-info-bg);
  color: var(--tn-600);
  font-size: var(--fs-aux);
  line-height: 1.7;

  p {
    margin: 0;
  }
}

.form-intro-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  margin-top: 1px;
  border-radius: 50%;
  background: var(--tn-primary);
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  flex: none;
}

.form-field {
  width: 100%;
}

.param-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.param-item {
  padding: 3px 10px;
  border: 1px solid var(--tn-200);
  border-radius: 999px;
  background: var(--tn-050);
  color: var(--tn-700);
  font-family: var(--tn-font-mono, monospace);
  font-size: var(--fs-mini);
}

.param-empty {
  margin: 0;
  color: var(--tn-600);
  font-size: var(--fs-aux);
}

.drawer-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.foot-tip {
  color: var(--tn-600);
  font-size: var(--fs-aux);

  i {
    color: var(--tn-danger);
    font-style: normal;
  }
}

.foot-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}

.confirm-text {
  margin: 0;
  color: var(--tn-600);
  font-size: var(--fs-aux);
  line-height: 1.8;
}
</style>
