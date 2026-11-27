<script lang="ts" setup>
// 邮件模版测试发送抽屉（产品需求-消息中心 V1.2 DEC-MSG-005）：行内带入模板、填收件邮箱、按模板占位符动态渲染参数，提交发真实邮件
// 收件邮箱与动态参数为发送接口入参（MailSendReqVO），非契约 DO 字段，按黄金模式对非契约字段手工接线（不走 v-model）
import { computed, reactive, ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnDialog } from '@/components/TnDialog'
import { TnDrawer } from '@/components/TnDrawer'
import { TnForm } from '@/components/TnForm'
import { TnFormSection } from '@/components/TnFormSection'
import { TnInput } from '@/components/TnInput'
import * as MailTemplateApi from '@/api/system/mail/template'
import { useDirtyCheck } from '@/hooks/web/useDirtyCheck'

defineOptions({ name: 'SystemMailTemplateSendForm' })

const message = useMessage()
const emit = defineEmits(['success'])

const visible = ref(false)
const submitting = ref(false)

const template = ref<any>({})

const defaultForm = () => ({
  toMails: '',
  templateParams: {} as Record<string, string>
})

const form = reactive<any>(defaultForm())
const dirty = useDirtyCheck(() => form)

const dialogTitle = computed(() => `测试发送 · ${template.value.name || ''}`)

// 占位符清单：从模板内容自动解析
const parsedParams = computed<string[]>(() =>
  [...String(template.value.content || '').matchAll(/\{(\w+)\}/g)].map((m) => m[1])
)

const formRules = reactive({
  toMails: [{ required: true, message: '请输入收件邮箱', trigger: 'blur' }]
})

const formFields = [
  { key: 'toMails', label: '收件邮箱', help: '多个邮箱用逗号分隔，提交后发出真实邮件' }
] as any[]

const formRef = ref()

const open = (row: any) => {
  template.value = { ...row }
  Object.assign(form, defaultForm())
  form.templateParams = parsedParams.value.reduce(
    (obj, item) => ({ ...obj, [item]: '' }),
    {} as Record<string, string>
  )
  dirty.snapshot()
  visible.value = true
}
defineExpose({ open })

/* ---------- 脏检查二次确认 ---------- */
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

/* ---------- 提交：原生 send-mail ---------- */
const submit = async () => {
  const ok = await formRef.value?.validate().catch(() => false)
  if (!ok) return
  const mails = String(form.toMails || '')
    .split(/[,，;；\s]+/)
    .map((s) => s.trim())
    .filter(Boolean)
  if (!mails.length) {
    message.warning('请输入收件邮箱')
    return
  }
  const invalid = mails.filter((m) => !/^[\w.%+-]+@[\w.-]+\.[A-Za-z]{2,}$/.test(m))
  if (invalid.length) {
    message.warning(`邮箱格式不正确：${invalid.join('、')}`)
    return
  }
  const missing = parsedParams.value.filter(
    (k) => form.templateParams[k] === undefined || form.templateParams[k] === ''
  )
  if (missing.length) {
    message.warning(`缺少必传参数：${missing.join('、')}`)
    return
  }
  submitting.value = true
  try {
    const logId = await MailTemplateApi.sendMail({
      toMails: mails,
      templateCode: template.value.code,
      templateParams: { ...form.templateParams }
    } as any)
    message.success('提交发送成功！发送结果，见发送日志编号：' + logId)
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
    size="640px"
    :before-close="requestClose"
    @update:modelValue="visible = $event"
  >
    <div class="form-body">
      <div class="form-intro">
        <span class="form-intro-mark">i</span>
        <p>测试发送会按模板当前标题、内容与所填参数，向指定邮箱发出一封真实邮件；发送结果可在邮件日志中按日志编号查看。</p>
      </div>

      <TnFormSection title="发送对象" description="指定收件邮箱" index="01">
        <TnForm
          ref="formRef"
          :model="form"
          :rules="formRules"
          :fields="formFields"
          :column-count="1"
          label-position="top"
        >
          <template #toMails>
            <div class="form-field">
              <TnInput
                :model-value="form.toMails"
                placeholder="请输入收件邮箱，多个邮箱用逗号分隔"
                @update:model-value="form.toMails = $event"
              />
            </div>
          </template>
        </TnForm>
      </TnFormSection>

      <TnFormSection title="模板参数" description="按模板占位符动态渲染，发送前校验必传" index="02">
        <div class="form-field">
          <template v-if="parsedParams.length">
            <div v-for="p in parsedParams" :key="p" class="param-row">
              <span class="param-key">{{ '{' + p + '}' }}</span>
              <div class="param-input">
                <TnInput
                  :model-value="form.templateParams[p]"
                  :placeholder="'请输入 ' + p + ' 参数'"
                  @update:model-value="form.templateParams[p] = $event"
                />
              </div>
            </div>
            <div class="param-hint">
              必传参数：<span v-for="p in parsedParams" :key="p" class="param-item">{{ p }}</span>
            </div>
          </template>
          <p v-else class="param-hint">该模板暂无 {xxx} 占位符，无需传参数，可直接发送。</p>
        </div>
      </TnFormSection>
    </div>

    <template #footer>
      <div class="drawer-foot">
        <span class="foot-tip">带 <i>*</i> 为必填项</span>
        <div class="foot-actions">
          <TnButton @click="requestClose()">取 消</TnButton>
          <TnButton variant="primary" :loading="submitting" @click="submit">
            {{ submitting ? '发送中…' : '发 送' }}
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

.param-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 10px;
}

.param-key {
  width: 140px;
  flex: none;
  color: var(--tn-700);
  font-family: var(--tn-font-mono, monospace);
  font-size: var(--fs-mini);
}

.param-input {
  flex: 1;
}

.param-hint {
  margin-top: 6px;
  color: var(--tn-600);
  font-size: var(--fs-mini);
}

.param-item {
  display: inline-block;
  padding: 1px 8px;
  margin-right: 6px;
  border: 1px solid var(--tn-200);
  border-radius: 999px;
  background: var(--tn-050);
  color: var(--tn-700);
  font-family: var(--tn-font-mono, monospace);
  font-size: var(--fs-mini);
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
