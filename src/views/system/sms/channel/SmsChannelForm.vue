<script lang="ts" setup>
// 短信渠道新增/编辑抽屉（字段口径 = 原生 SmsChannelVO：签名/渠道编码/状态/API 账号/密钥/回调 URL/备注）
// 必填校验唯一来源是 formRules；字段必须带 prop 注册，否则 validate() 空转（登录页 S6 事故口径）
import { computed, reactive, ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnDialog } from '@/components/TnDialog'
import { TnDrawer } from '@/components/TnDrawer'
import { TnForm } from '@/components/TnForm'
import { TnFormSection } from '@/components/TnFormSection'
import { TnInput } from '@/components/TnInput'
import { TnSelect } from '@/components/TnSelect'
import * as SmsChannelApi from '@/api/system/sms/smsChannel'
import { useDirtyCheck } from '@/hooks/web/useDirtyCheck'
import { commonStatusOptions } from '@/constants/commonStatus'

defineOptions({ name: 'SystemSmsChannelForm' })

const message = useMessage()
const emit = defineEmits(['success'])

const visible = ref(false)
const submitting = ref(false)
const formType = ref<'create' | 'update'>('create')

const channelCodeOptions = [
  { label: '阿里云', value: 'ALIYUN' },
  { label: '腾讯云', value: 'TENCENT' },
  { label: '华为云', value: 'HUAWEI' },
  { label: '容联云', value: 'CLOOPEN' },
  { label: '网易云', value: 'NETEASE' },
  { label: '其他', value: 'OTHER' }
]

const defaultForm = () => ({
  id: undefined as number | undefined,
  signature: '',
  code: '',
  status: 0,
  apiKey: '',
  apiSecret: '',
  callbackUrl: '',
  remark: ''
})

const form = reactive<any>(defaultForm())
const dirty = useDirtyCheck(() => form)

const isEdit = computed(() => formType.value === 'update')
const dialogTitle = computed(() => (isEdit.value ? '编辑短信渠道' : '新增短信渠道'))

// 契约 required=true：短信签名 / 渠道编码 / 启用状态 / 短信 API 的账号 / 短信 API 的密钥
const formRules = reactive({
  signature: [{ required: true, message: '短信签名不能为空', trigger: 'blur' }],
  code: [{ required: true, message: '渠道编码不能为空', trigger: 'change' }],
  status: [{ required: true, message: '启用状态不能为空', trigger: 'change' }],
  apiKey: [{ required: true, message: '短信 API 的账号不能为空', trigger: 'blur' }],
  apiSecret: [{ required: true, message: '短信 API 的密钥不能为空', trigger: 'blur' }]
})

const formFields = [
  { key: 'signature', label: '短信签名', help: '短信抬头署名，如【禾丰TMS】，需与渠道商报备一致' },
  { key: 'code', label: '渠道编码', help: '短信服务商通道，决定实际投递渠道' },
  { key: 'status', label: '启用状态' },
  { key: 'apiKey', label: '短信 API 的账号', help: '渠道商分配的 AccessKey / AppId 等账号凭据' },
  { key: 'apiSecret', label: '短信 API 的密钥', help: '渠道商分配的密钥，请妥善保管，勿外传' },
  { key: 'callbackUrl', label: '短信发送回调 URL', span: 2, help: '选填，用于接收渠道商回执的回调地址' },
  { key: 'remark', label: '备注', span: 2, help: '选填，说明渠道用途' }
] as any[]

const formRef = ref()

/** 打开抽屉：create 新增 / update 编辑 */
const open = (type: 'create' | 'update', row?: any) => {
  formType.value = type
  Object.assign(form, defaultForm())
  if (type === 'update' && row) {
    Object.assign(form, {
      id: row.id,
      signature: row.signature,
      code: row.code,
      status: row.status,
      apiKey: row.apiKey,
      apiSecret: row.apiSecret,
      callbackUrl: row.callbackUrl || '',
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
      await SmsChannelApi.updateSmsChannel(form as any)
      message.success('短信渠道已更新')
    } else {
      await SmsChannelApi.createSmsChannel(form as any)
      message.success('短信渠道已创建')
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
        <p>短信渠道是短信发送的服务商通道：签名需与渠道商报备一致，API 账号/密钥由渠道商分配，保存后即可被短信模板引用。</p>
      </div>

      <TnFormSection title="渠道信息" description="签名、渠道编码与启用状态" index="01">
        <TnForm
          ref="formRef"
          :model="form"
          :rules="formRules"
          :fields="formFields"
          :column-count="2"
          label-position="top"
        >
          <template #signature>
            <div class="form-field" data-token="signature">
              <TnInput v-model="form.signature" :maxlength="64" show-word-limit placeholder="请输入短信签名" clearable />
            </div>
          </template>
          <template #code>
            <div class="form-field" data-token="code">
              <TnSelect v-model="form.code" :options="channelCodeOptions" placeholder="请选择渠道编码" />
            </div>
          </template>
          <template #status>
            <div class="form-field" data-token="status">
              <TnSelect v-model="form.status" :options="commonStatusOptions" placeholder="请选择启用状态" />
            </div>
          </template>
          <template #apiKey>
            <div class="form-field" data-token="apiKey">
              <TnInput v-model="form.apiKey" :maxlength="128" show-word-limit placeholder="请输入短信 API 的账号" clearable />
            </div>
          </template>
          <template #apiSecret>
            <div class="form-field" data-token="apiSecret">
              <TnInput v-model="form.apiSecret" :maxlength="128" show-word-limit placeholder="请输入短信 API 的密钥" clearable />
            </div>
          </template>
          <template #callbackUrl>
            <div class="form-field" data-token="callbackUrl">
              <TnInput
                v-model="form.callbackUrl"
                :maxlength="255"
                placeholder="请输入短信发送回调 URL"
                clearable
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
