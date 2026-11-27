<script lang="ts" setup>
// 测试发送抽屉（PRD V1.1 §11 D2）：选模板（带入）、填占位参数、指定接收用户，提交发真实站内信
// 接收用户用登记件 TnUserPicker（capability ui.user-picker），页面不手搓选人弹窗
import { computed, reactive, ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnDialog } from '@/components/TnDialog'
import { TnDrawer } from '@/components/TnDrawer'
import { TnForm } from '@/components/TnForm'
import { TnFormSection } from '@/components/TnFormSection'
import { TnInput } from '@/components/TnInput'
import { TnUserPicker } from '@/components/TnUserPicker'
import * as TemplateApi from '@/api/system/notify/template'
import { useDirtyCheck } from '@/hooks/web/useDirtyCheck'

defineOptions({ name: 'SystemNotifyTemplateSendForm' })

const message = useMessage()
const emit = defineEmits(['success'])

const visible = ref(false)
const submitting = ref(false)

const template = ref<any>({})

const defaultForm = () => ({
  userId: undefined as number | undefined,
  params: ''
})

const form = reactive<any>(defaultForm())
const dirty = useDirtyCheck(() => form)

const dialogTitle = computed(() => `测试发送 · ${template.value.name || ''}`)

// 占位符清单：从模板内容自动解析
const parsedParams = computed<string[]>(() =>
  [...String(template.value.content || '').matchAll(/\{(\w+)\}/g)].map((m) => m[1])
)

const receiverName = ref('')

const formRules = reactive({
  userId: [{ required: true, message: '请选择接收用户', trigger: 'change' }],
  params: [{ required: true, message: '请填写占位参数 JSON', trigger: 'blur' }]
})

const formFields = [
  { key: 'userId', label: '接收用户', help: '从用户选择器指定接收人，发出真实站内信' },
  { key: 'params', label: '占位参数（JSON）', span: 2, help: '键为模板内容占位符名，发送时按此渲染' }
] as any[]

const formRef = ref()
const pickerRef = ref()

const open = (row: any) => {
  template.value = { ...row }
  Object.assign(form, defaultForm())
  receiverName.value = ''
  dirty.snapshot()
  visible.value = true
}
defineExpose({ open })

const openPicker = () => pickerRef.value?.open()

const onUserSelected = (rows: any[]) => {
  const picked = rows?.[0]
  if (!picked) return
  form.userId = picked.id
  receiverName.value = `${picked.nickname || picked.username}（${picked.deptName || '未分配部门'}）`
  dirty.snapshot()
}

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

/* ---------- 提交：原生 send-notify ---------- */
const submit = async () => {
  const ok = await formRef.value?.validate().catch(() => false)
  if (!ok) return
  let params: Record<string, any>
  try {
    params = JSON.parse(form.params || '{}')
  } catch {
    message.error('占位参数必须是合法 JSON，例如 {"orderNo":"YD-2026-1001"}')
    return
  }
  const missing = parsedParams.value.filter((k) => params[k] === undefined || params[k] === '')
  if (missing.length) {
    message.warning(`缺少必传参数：${missing.join('、')}`)
    return
  }
  submitting.value = true
  try {
    await TemplateApi.sendNotify({
      userId: form.userId,
      templateCode: template.value.code,
      templateParams: params
    } as any)
    message.success('测试发送成功，对方消息中心与铃铛立即可见')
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
        <p>测试发送会按模板当前内容与所填参数，向指定用户发出一条真实站内信；对方消息中心与顶栏铃铛立即可见。</p>
      </div>

      <TnFormSection title="发送对象" description="指定接收用户" index="01">
        <TnForm
          ref="formRef"
          :model="form"
          :rules="formRules"
          :fields="formFields"
          :column-count="1"
          label-position="top"
        >
          <template #userId>
            <div class="form-field">
              <div class="receiver-row">
                <TnInput :model-value="receiverName" disabled placeholder="请从用户选择器指定接收用户" />
                <TnButton variant="primary" @click="openPicker">选择用户</TnButton>
              </div>
            </div>
          </template>
          <template #params>
            <div class="form-field">
              <TnInput
                v-model="form.params"
                type="textarea"
                :rows="5"
                placeholder='请输入 JSON，例如 {"orderNo":"YD-2026-1001","limitValue":"10%"}'
              />
              <div v-if="parsedParams.length" class="param-hint">
                必传参数：<span v-for="p in parsedParams" :key="p" class="param-item">{{ p }}</span>
              </div>
              <p v-else class="param-hint">该模板暂无占位符，可直接填 {}。</p>
            </div>
          </template>
        </TnForm>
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

  <!-- 接收用户选择器：登记件 TnUserPicker（capability ui.user-picker），单选 -->
  <TnUserPicker
    ref="pickerRef"
    title="选择接收用户"
    :multiple="false"
    @selected="onUserSelected"
  />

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

.receiver-row {
  display: flex;
  gap: 8px;

  .tn-input-wrapper,
  :deep(.el-input) {
    flex: 1;
  }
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
