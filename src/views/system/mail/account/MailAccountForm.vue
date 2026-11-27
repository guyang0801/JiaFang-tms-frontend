<script lang="ts" setup>
// 邮箱账号新增/编辑抽屉（字段口径 = 原生 MailAccountVO：邮箱/用户名/密码/SMTP 域名/端口/SSL/STARTTLS/备注）
// 必填校验唯一来源是 formRules；字段必须带 prop 注册，否则 validate() 空转（登录页 S6 事故口径）
import { computed, reactive, ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnDialog } from '@/components/TnDialog'
import { TnDrawer } from '@/components/TnDrawer'
import { TnForm } from '@/components/TnForm'
import { TnFormSection } from '@/components/TnFormSection'
import { TnInput } from '@/components/TnInput'
import { TnInputNumber } from '@/components/TnInputNumber'
import { TnSelect } from '@/components/TnSelect'
import * as MailAccountApi from '@/api/system/mail/account'
import { useDirtyCheck } from '@/hooks/web/useDirtyCheck'

defineOptions({ name: 'SystemMailAccountForm' })

const message = useMessage()
const emit = defineEmits(['success'])

const visible = ref(false)
const submitting = ref(false)
const formType = ref<'create' | 'update'>('create')

const enableOptions = [
  { label: '开启', value: true },
  { label: '关闭', value: false }
]

const defaultForm = () => ({
  id: undefined as number | undefined,
  mail: '',
  username: '',
  password: '',
  host: '',
  port: 465,
  sslEnable: true,
  starttlsEnable: false,
  remark: ''
})

const form = reactive<any>(defaultForm())
const dirty = useDirtyCheck(() => form)

const isEdit = computed(() => formType.value === 'update')
const dialogTitle = computed(() => (isEdit.value ? '编辑邮箱账号' : '新增邮箱账号'))

// 契约 required=true：邮箱 / 用户名 / 密码 / SMTP 域名 / 端口 / SSL / STARTTLS
const formRules = reactive({
  mail: [
    { required: true, message: '邮箱不能为空', trigger: 'blur' },
    { type: 'email', message: '请输入正确的邮箱格式', trigger: ['blur', 'change'] }
  ],
  username: [{ required: true, message: '用户名不能为空', trigger: 'blur' }],
  password: [{ required: true, message: '密码不能为空', trigger: 'blur' }],
  host: [{ required: true, message: 'SMTP 服务器域名不能为空', trigger: 'blur' }],
  port: [{ required: true, message: 'SMTP 服务器端口不能为空', trigger: 'blur' }],
  sslEnable: [{ required: true, message: '是否开启 SSL 不能为空', trigger: 'change' }],
  starttlsEnable: [{ required: true, message: '是否开启 STARTTLS 不能为空', trigger: 'change' }]
})

const formFields = [
  { key: 'mail', label: '邮箱', help: '发件邮箱地址，收件人可见的发件人邮箱' },
  { key: 'username', label: '用户名', help: 'SMTP 登录账号，通常与邮箱一致' },
  { key: 'password', label: '密码', help: 'SMTP 登录密码或授权码，列表不回显明文' },
  { key: 'host', label: 'SMTP 服务器域名', help: '如 smtp.exmail.qq.com' },
  { key: 'port', label: 'SMTP 服务器端口', help: 'SSL 常用 465，STARTTLS 常用 587' },
  { key: 'sslEnable', label: '是否开启 SSL' },
  { key: 'starttlsEnable', label: '是否开启 STARTTLS' },
  { key: 'remark', label: '备注', span: 2, help: '选填，说明账号用途' }
] as any[]

const formRef = ref()

/** 打开抽屉：create 新增 / update 编辑 */
const open = (type: 'create' | 'update', row?: any) => {
  formType.value = type
  Object.assign(form, defaultForm())
  if (type === 'update' && row) {
    Object.assign(form, {
      id: row.id,
      mail: row.mail,
      username: row.username,
      password: row.password || '',
      host: row.host,
      port: row.port,
      sslEnable: !!row.sslEnable,
      starttlsEnable: !!row.starttlsEnable,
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
      await MailAccountApi.updateMailAccount(form as any)
      message.success('邮箱账号已更新')
    } else {
      await MailAccountApi.createMailAccount(form as any)
      message.success('邮箱账号已创建')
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
        <p>邮箱账号是邮件发送的 SMTP 凭据：保存后即可被邮件模板引用；SSL 与 STARTTLS 一般二选一（SSL 配 465 端口、STARTTLS 配 587 端口）。</p>
      </div>

      <TnFormSection title="账号信息" description="邮箱、凭据与 SMTP 服务器" index="01">
        <TnForm
          ref="formRef"
          :model="form"
          :rules="formRules"
          :fields="formFields"
          :column-count="2"
          label-position="top"
        >
          <template #mail>
            <div class="form-field" data-token="mail">
              <TnInput v-model="form.mail" :maxlength="255" show-word-limit placeholder="请输入邮箱" clearable />
            </div>
          </template>
          <template #username>
            <div class="form-field" data-token="username">
              <TnInput v-model="form.username" :maxlength="64" show-word-limit placeholder="请输入用户名" clearable />
            </div>
          </template>
          <template #password>
            <div class="form-field" data-token="password">
              <TnInput
                v-model="form.password"
                type="password"
                show-password
                :maxlength="128"
                placeholder="请输入密码"
              />
            </div>
          </template>
          <template #host>
            <div class="form-field" data-token="host">
              <TnInput v-model="form.host" :maxlength="255" show-word-limit placeholder="请输入 SMTP 服务器域名" clearable />
            </div>
          </template>
          <template #port>
            <div class="form-field" data-token="port">
              <TnInputNumber v-model="form.port" :min="1" :max="65535" placeholder="请输入 SMTP 服务器端口" />
            </div>
          </template>
          <template #sslEnable>
            <div class="form-field" data-token="sslEnable">
              <TnSelect v-model="form.sslEnable" :options="enableOptions" placeholder="请选择是否开启 SSL" />
            </div>
          </template>
          <template #starttlsEnable>
            <div class="form-field" data-token="starttlsEnable">
              <TnSelect v-model="form.starttlsEnable" :options="enableOptions" placeholder="请选择是否开启 STARTTLS" />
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
