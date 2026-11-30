<script lang="ts" setup>
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
// 必填校验必须由带 prop 的表单项注册：走 TnForm 的 fields 模式（内部渲染 ElFormItem），
// 页面只写具名插槽——raw 模式只透传插槽，裸 div 不注册字段会导致 validate() 空转（S6 D1）。
// 页面层不直接写裸 el-* 标签（UI 规范 BLOCK）。
import { TnButton } from '@/components/TnButton'
import { TnCheckbox } from '@/components/TnCheckbox'
import { TnForm } from '@/components/TnForm'
import { TnInput } from '@/components/TnInput'
import { TnTabs } from '@/components/TnTabs'
import Verify from '../../components/Verifition/src/Verify.vue'
import * as LoginApi from '@/api/login'
import * as authUtil from '@/utils/auth'

defineOptions({ name: 'LoginPrototype' })

const { push } = useRouter()

const captchaEnabled = import.meta.env.VITE_APP_CAPTCHA_ENABLE === 'true'

// 登录页在页面内展示失败原因（describeError / resetErrorText），请求层不再重复弹通知
const silentError = { silentErrorMessage: true }

// 单网址双身份：1=内部人员（管理端），2=承运商（承运商端）；
// 与后端 account_type 强校验，选错身份直接拒绝登录。
const loginRole = ref<1 | 2>(1)
const roleTabs = [
  { key: '1', label: '内部人员' },
  { key: '2', label: '承运商' }
]
const onRoleChange = (key: string) => {
  loginRole.value = key === '2' ? 2 : 1
  feedback.value = ''
}

const form = reactive({
  tenantCode: '',
  username: '',
  password: '',
  captchaVerification: '',
  rememberMe: true
})

// 契约静态规则保留四个必填；实际校验用 effectiveRules（验证码由 Verify 弹层单独把关）
const loginRules = {
  tenantCode: [{ required: true, message: '请输入组织编码', trigger: 'blur' }],
  username: [{ required: true, message: '请输入账号', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
  captchaVerification: [{ required: true, message: '请完成滑块验证', trigger: 'change' }]
}

const effectiveRules = computed(() => ({
  ...loginRules,
  captchaVerification: [] as any[]
}))

// fields 只用于注册校验字段（label 由各插槽自绘，故不传 label）
const loginFields = computed(() => {
  const list: any[] = [{ key: 'tenantCode' }, { key: 'username' }, { key: 'password' }]
  if (captchaEnabled) list.push({ key: 'captchaVerification' })
  return list
})

const formRef = ref<any>()
const verifyRef = ref<any>()
const loading = ref(false)
const feedback = ref('')
const feedbackTone = ref<'error' | 'info'>('error')

// ===== 忘记密码：短信自助重置（CHG MOD-009，2026-11-26 需求方批准）=====
// 后端复用芋道原生匿名接口：/system/auth/send-sms-code（scene=23）+ /system/auth/reset-password
const mode = ref<'login' | 'reset'>(
  new URLSearchParams(window.location.search).get('reset') === '1' ? 'reset' : 'login'
)
const SMS_SCENE_RESET_PASSWORD = 23

const resetForm = reactive({
  resetTenantCode: '',
  mobile: '',
  smsCode: '',
  newPassword: '',
  confirmPassword: ''
})

const resetRules = {
  resetTenantCode: [{ required: true, message: '请输入组织编码', trigger: 'blur' }],
  mobile: [{ required: true, message: '请输入手机号', trigger: 'blur' }],
  smsCode: [{ required: true, message: '请输入短信验证码', trigger: 'blur' }],
  newPassword: [{ required: true, message: '请输入新密码', trigger: 'blur' }],
  confirmPassword: [{ required: true, message: '请再次输入新密码', trigger: 'blur' }]
}

const resetFields = [
  { key: 'resetTenantCode' },
  { key: 'mobile' },
  { key: 'smsCode' },
  { key: 'newPassword' },
  { key: 'confirmPassword' }
]

const resetFormRef = ref<any>()
const resetFeedback = ref('')
const resetTone = ref<'error' | 'info'>('error')
const sending = ref(false)
const resetting = ref(false)
const countdown = ref(0)
let smsTimer: any = null

const onForgot = () => {
  feedback.value = ''
  resetFeedback.value = ''
  mode.value = 'reset'
}

const backToLogin = () => {
  resetFeedback.value = ''
  mode.value = 'login'
}

// 请求层已把后端 msg 透传进 error.message（D4），页面据此给出可读文案；
// 页面自行提示，故调用这些接口时传 silentErrorMessage，请求层不再重复弹通知
const resetErrorText = (err: any) => {
  const msg = String(err?.msg || err?.message || err || '').trim()
  if (!msg || /^error$/i.test(msg)) return '操作未成功，请稍后重试'
  if (/短信|sms|渠道|未配置|未开通/i.test(msg)) return '短信服务未开通，请联系本单位管理员重置'
  if (/频繁|限流/i.test(msg)) return '发送过于频繁，请 1 分钟后再试'
  return msg
}

const sendSmsCode = async () => {
  resetFeedback.value = ''
  resetTone.value = 'error'
  if (!resetForm.resetTenantCode) {
    resetFeedback.value = '请先填写组织编码'
    return
  }
  if (!/^1\d{10}$/.test(resetForm.mobile)) {
    resetFeedback.value = '请输入 11 位手机号'
    return
  }
  sending.value = true
  try {
    const tenantId = await LoginApi.getTenantIdByCode(resetForm.resetTenantCode, silentError)
    authUtil.setTenantId(tenantId)
    await LoginApi.sendSmsCode(
      { mobile: resetForm.mobile, scene: SMS_SCENE_RESET_PASSWORD } as any,
      silentError
    )
    resetTone.value = 'info'
    resetFeedback.value = '验证码已发送，请查收短信'
    countdown.value = 60
    if (smsTimer) clearInterval(smsTimer)
    smsTimer = setInterval(() => {
      countdown.value -= 1
      if (countdown.value <= 0 && smsTimer) clearInterval(smsTimer)
    }, 1000)
  } catch (err: any) {
    resetFeedback.value = resetErrorText(err)
  } finally {
    sending.value = false
  }
}

const submitReset = async () => {
  resetFeedback.value = ''
  resetTone.value = 'error'
  const valid = await resetFormRef.value?.validate().catch(() => false)
  if (!valid) return
  if (resetForm.newPassword !== resetForm.confirmPassword) {
    resetFeedback.value = '两次输入的新密码不一致'
    return
  }
  resetting.value = true
  try {
    await LoginApi.smsResetPassword(
      {
        mobile: resetForm.mobile,
        code: resetForm.smsCode,
        password: resetForm.newPassword
      } as any,
      silentError
    )
    feedbackTone.value = 'info'
    feedback.value = '密码已重置，请用新密码登录'
    form.password = ''
    mode.value = 'login'
    resetFeedback.value = ''
  } catch (err: any) {
    resetFeedback.value = resetErrorText(err)
  } finally {
    resetting.value = false
  }
}

const showCaptcha = () => {
  verifyRef.value?.show()
}

const describeError = (err: any) => {
  const msg = String(err?.msg || err?.message || err || '').trim()
  // 兜底：拿不到后端 msg 时不原样显示英文 'error'
  if (!msg || /^error$/i.test(msg)) return '登录失败，请检查组织编码、账号和密码'
  if (msg.includes('登录身份') || msg.includes('账号类型')) return '所选登录身份与账号类型不匹配，请切换身份后重试'
  if (msg.includes('租户') || msg.includes('tenant') || msg.includes('分公司') || msg.includes('组织')) return '组织编码未找到，请核对后重试'
  if (msg.includes('验证码')) return '滑块验证未通过，请重试'
  if (msg.includes('锁定') || msg.includes('locked')) return '账号已锁定，请 30 分钟后再试'
  if (msg.includes('Bad credentials') || msg.includes('账号或密码')) return '账号或密码错误，请重试'
  return msg || '登录失败，请检查组织编码、账号和密码'
}

const doLogin = async () => {
  loading.value = true
  try {
    const tenantId = await LoginApi.getTenantIdByCode(form.tenantCode, silentError)
    authUtil.setTenantId(tenantId)
    const token = await LoginApi.login({ ...form, loginRole: loginRole.value } as any, silentError)
    if (!token) throw new Error('登录失败')
    if (form.rememberMe) authUtil.setLoginForm({ ...form } as any)
    else authUtil.removeLoginForm()
    authUtil.setToken(token as any)
    await push('/')
  } catch (err: any) {
    feedbackTone.value = 'error'
    feedback.value = describeError(err)
  } finally {
    loading.value = false
  }
}

const handleVerifySuccess = async (params: any) => {
  form.captchaVerification = params?.captchaVerification || ''
  await doLogin()
}

const submit = async () => {
  feedback.value = ''
  feedbackTone.value = 'error'
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  if (captchaEnabled && !form.captchaVerification) {
    showCaptcha()
    return
  }
  await doLogin()
}
</script>

<template>
  <div class="login-page">
    <div class="login-frame">
      <section class="login-brand">
        <div class="brand-grid" aria-hidden="true"></div>
        <div class="brand-radial" aria-hidden="true"></div>

        <div class="brand-content">
          <div class="brand-head">
            <div class="brand-logo">禾</div>
            <div>
              <div class="brand-name">宝奇平台</div>
              <div class="brand-sub">TMS 运输管理平台</div>
            </div>
          </div>

          <div class="brand-copy">
            <div class="brand-eyebrow">TRANSPORT MANAGEMENT SYSTEM</div>
            <h1 class="brand-title">运输全链路<br /><span>一屏协同</span></h1>
            <p class="brand-desc">
              连接甲方货主、承运商与司机，覆盖订单、配载、在途、回单与结算的全链路数字化。
            </p>

            <div class="brand-points">
              <div class="point">
                <span class="point-index">01</span>
                <span><b>全程可视</b> · 订单到回单，状态实时可查</span>
              </div>
              <div class="point">
                <span class="point-index">02</span>
                <span><b>安全可靠</b> · 组织隔离，操作全程留痕</span>
              </div>
              <div class="point">
                <span class="point-index">03</span>
                <span><b>高效协同</b> · 货主、承运商、司机同平台协作</span>
              </div>
            </div>
          </div>

          <div class="brand-foot">BAOQI PLATFORM · SINCE 2026</div>
        </div>
      </section>

      <div class="login-form-panel">
        <div class="form-inner">
        <div v-show="mode === 'login'">
        <header class="form-head">
          <h2 class="form-title">账号登录</h2>
          <p class="form-sub">{{ loginRole === 1 ? '使用内部账号进入管理端' : '使用承运商账号进入承运商端' }}</p>
        </header>

        <div class="login-role-tabs" data-token="loginRole" data-gate="loginRole">
          <TnTabs
            :model-value="String(loginRole)"
            :tabs="roleTabs"
            @update:model-value="onRoleChange"
          />
        </div>

        <TnForm
          ref="formRef"
          class="login-form"
          :model="form"
          :rules="effectiveRules"
          :fields="loginFields"
          :column-count="1"
          label-position="top"
          @submit="submit"
        >
          <template #tenantCode>
            <div class="login-field" data-token="tenantCode" data-gate="tenantResolve">
              <label class="field-label"><i>*</i>组织编码</label>
              <TnInput v-model="form.tenantCode" size="large" placeholder="请输入组织编码" autocomplete="off">
                <template #prefix>
                  <svg viewBox="0 0 24 24" class="input-icon" aria-hidden="true">
                    <path d="M4 21V7l8-4 8 4v14M4 21h16M9 21v-5h6v5" />
                  </svg>
                </template>
              </TnInput>
            </div>
          </template>

          <template #username>
            <div class="login-field" data-token="username">
              <label class="field-label"><i>*</i>账号</label>
              <TnInput v-model="form.username" size="large" placeholder="请输入账号" autocomplete="username">
                <template #prefix>
                  <svg viewBox="0 0 24 24" class="input-icon" aria-hidden="true">
                    <circle cx="12" cy="8" r="3.5" />
                    <path d="M5 20c0-3.9 3.1-7 7-7s7 3.1 7 7" />
                  </svg>
                </template>
              </TnInput>
            </div>
          </template>

          <template #password>
            <div class="login-field" data-token="password">
              <label class="field-label"><i>*</i>密码</label>
              <TnInput
                v-model="form.password"
                type="password"
                size="large"
                show-password
                placeholder="请输入密码"
                autocomplete="current-password"
              >
                <template #prefix>
                  <svg viewBox="0 0 24 24" class="input-icon" aria-hidden="true">
                    <path d="M6 10h12a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Z" />
                    <path d="M8 10V7a4 4 0 0 1 8 0v3" />
                  </svg>
                </template>
              </TnInput>
            </div>
          </template>

          <template #captchaVerification>
            <div class="login-field captcha-field" data-token="captchaVerification">
              <label class="field-label"><i>*</i>安全验证</label>
              <button type="button" class="captcha-trigger" @click="showCaptcha">
                <span>{{ form.captchaVerification ? '验证通过，可登录' : '点击完成滑块验证' }}</span>
                <span class="captcha-action">{{ form.captchaVerification ? '已通过' : '验证' }}</span>
              </button>
            </div>
          </template>
          <template #footer>
            <input v-model="form.captchaVerification" type="hidden" />

            <div class="login-remember" data-token="rememberMe" data-gate="rememberMe">
              <TnCheckbox v-model="form.rememberMe">记住登录信息</TnCheckbox>
              <button type="button" class="forgot-link" data-gate="resetEntry" @click="onForgot">忘记密码?</button>
            </div>

            <p v-if="feedback" class="feedback" :class="`feedback--${feedbackTone}`">{{ feedback }}</p>

            <div class="login-submit" data-gate="loginSubmit">
              <TnButton
                variant="primary"
                size="large"
                native-type="submit"
                class="login-submit-btn"
                :loading="loading"
              >
                登录
              </TnButton>
            </div>
          </template>
        </TnForm>

        <p class="form-note">{{ loginRole === 1 ? '内部人员请使用本单位编码 + 账号 + 密码登录。' : '承运商请使用挂靠组织编码 + 承运商账号 + 密码登录。' }}</p>
        </div>

        <!-- 忘记密码：短信自助重置（CHG MOD-009，2026-11-26 需求方批准） -->
        <div v-show="mode === 'reset'">
          <header class="form-head">
            <h2 class="form-title">重置密码</h2>
            <p class="form-sub">通过手机号短信验证重置登录密码</p>
          </header>

          <TnForm
            ref="resetFormRef"
            class="login-form"
            :model="resetForm"
            :rules="resetRules"
            :fields="resetFields"
            :column-count="1"
            label-position="top"
            @submit="submitReset"
          >
            <template #resetTenantCode>
              <div class="login-field" data-token="resetTenantCode">
                <label class="field-label"><i>*</i>组织编码</label>
                <TnInput
                  v-model="resetForm.resetTenantCode"
                  size="large"
                  placeholder="请输入组织编码"
                  autocomplete="off"
                />
              </div>
            </template>

            <template #mobile>
              <div class="login-field" data-token="mobile" data-gate="sendSmsCode">
                <label class="field-label"><i>*</i>手机号</label>
                <div class="mobile-row">
                  <TnInput v-model="resetForm.mobile" size="large" placeholder="请输入登录手机号" autocomplete="tel" />
                  <button
                    type="button"
                    class="code-btn"
                    :disabled="sending || countdown > 0"
                    @click="sendSmsCode"
                  >
                    {{ countdown > 0 ? `${countdown}s` : sending ? '发送中' : '发送验证码' }}
                  </button>
                </div>
              </div>
            </template>

            <template #smsCode>
              <div class="login-field" data-token="smsCode">
                <label class="field-label"><i>*</i>短信验证码</label>
                <TnInput
                  v-model="resetForm.smsCode"
                  size="large"
                  placeholder="请输入 6 位验证码"
                  autocomplete="one-time-code"
                />
              </div>
            </template>

            <template #newPassword>
              <div class="login-field" data-token="newPassword">
                <label class="field-label"><i>*</i>新密码</label>
                <TnInput
                  v-model="resetForm.newPassword"
                  type="password"
                  size="large"
                  show-password
                  placeholder="4-16 位新密码"
                  autocomplete="new-password"
                />
              </div>
            </template>

            <template #confirmPassword>
              <div class="login-field" data-token="confirmPassword">
                <label class="field-label"><i>*</i>确认新密码</label>
                <TnInput
                  v-model="resetForm.confirmPassword"
                  type="password"
                  size="large"
                  show-password
                  placeholder="再次输入新密码"
                  autocomplete="new-password"
                />
              </div>
            </template>

            <template #footer>
              <p v-if="resetFeedback" class="feedback" :class="`feedback--${resetTone}`">{{ resetFeedback }}</p>
              <div class="login-submit" data-gate="resetSubmit">
                <TnButton
                  variant="primary"
                  size="large"
                  native-type="submit"
                  class="login-submit-btn"
                  :loading="resetting"
                >
                  重置密码
                </TnButton>
              </div>
              <div class="login-remember reset-back">
                <button type="button" class="forgot-link" @click="backToLogin">返回登录</button>
              </div>
            </template>
          </TnForm>

          <p class="form-note">短信验证码 5 分钟内有效；收不到短信请联系本单位管理员。</p>
        </div>

        <Verify
          v-if="captchaEnabled"
          ref="verifyRef"
          captchaType="blockPuzzle"
          :imgSize="{ width: '400px', height: '200px' }"
          mode="pop"
          @success="handleVerifySuccess"
        />

        <footer class="page-foot">Copyright © 2026 禾丰甲方 TMS · 宝奇平台</footer>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.login-page {
  min-height: 100vh;
  font-family: var(--font);
  background: var(--tn-050);
}

.login-frame {
  display: grid;
  grid-template-columns: 58% 42%;
  width: 100%;
  min-height: 100vh;
  background: var(--tn-050);
  overflow: hidden;
}

.login-brand {
  position: relative;
  display: flex;
  min-height: 100vh;
  padding: 52px 64px;
  overflow: hidden;
  background: var(--shell-sidebar-bg);
  color: var(--tn-050);
}

.brand-grid {
  position: absolute;
  inset: 0;
  background-image: repeating-linear-gradient(
      0deg,
      transparent,
      transparent 39px,
      var(--shell-submenu-bg) 40px
    ),
    repeating-linear-gradient(90deg, transparent, transparent 39px, var(--shell-submenu-bg) 40px);
  opacity: 0.4;
  pointer-events: none;
}

.brand-radial {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at 88% 12%, var(--shell-submenu-bg), transparent 58%);
  pointer-events: none;
}

.brand-content {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  width: 100%;
}

.brand-head {
  display: flex;
  align-items: center;
  gap: 12px;
}

.brand-logo {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: var(--tn-radius-sm);
  background: var(--grad-brand);
  font-size: var(--fs-body);
  font-weight: 700;
}

.brand-name {
  font-size: var(--fs-body);
  font-weight: 600;
  letter-spacing: 0.02em;
}

.brand-sub {
  margin-top: 2px;
  color: var(--n-400);
  font-size: var(--fs-mini);
  letter-spacing: 0.04em;
}

.brand-copy {
  margin-top: auto;
  margin-bottom: auto;
  padding: 40px 0;
}

.brand-eyebrow {
  margin-bottom: 18px;
  color: var(--c-info);
  font-size: var(--fs-mini);
  letter-spacing: 0.18em;
}

.brand-title {
  margin: 0 0 20px;
  font-size: 38px;
  line-height: 1.28;
  font-weight: 600;
  letter-spacing: 0.01em;

  span {
    color: var(--c-info);
  }
}

.brand-desc {
  max-width: 380px;
  margin: 0;
  color: var(--n-300);
  font-size: var(--fs-body);
  line-height: 1.9;
}

.brand-points {
  display: flex;
  flex-direction: column;
  gap: 14px;
  margin-top: 34px;
}

.point {
  display: flex;
  align-items: center;
  gap: 12px;
  color: var(--n-300);
  font-size: var(--fs-aux);

  b {
    color: var(--n-200);
    font-weight: 600;
  }
}

.point-index {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border: 1px solid var(--shell-submenu-bg);
  border-radius: 50%;
  color: var(--c-info);
  font-size: var(--fs-mini);
  letter-spacing: 0.02em;
  flex: none;
}

.brand-foot {
  color: var(--n-500);
  font-size: var(--fs-mini);
  letter-spacing: 0.12em;
}

.login-form-panel {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 100vh;
  padding: 48px 56px;
  box-sizing: border-box;
  background: var(--tn-050);
}

.form-inner {
  width: 100%;
  max-width: 340px;
}

.form-head {
  margin-bottom: 24px;
}

.form-title {
  margin: 0;
  color: var(--tn-900);
  font-size: 22px;
  font-weight: 600;
  letter-spacing: 0.01em;
}

.form-sub {
  margin: 6px 0 0;
  color: var(--tn-500);
  font-size: var(--fs-aux);
}

// 单网址双身份：内部人员 / 承运商 切换（复用已登记的 TnTabs）
.login-role-tabs {
  margin: 18px 0 20px;
  :deep(.tn-tabs__label) {
    font-weight: 600;
  }
}

// TnForm fields 模式只为注册校验字段（label 自绘）：压平内部网格与 EP 默认间距，版式与冻结原型一致
.login-form :deep(.tn-form-grid) {
  display: block;
  gap: 0;
}

.login-form :deep(.el-form-item) {
  margin-bottom: 0;
}

.login-form :deep(.el-form-item__label) {
  display: none;
}

.login-form :deep(.el-form-item__content) {
  display: block;
  line-height: inherit;
}

.login-form :deep(.el-form-item__error) {
  position: static;
  padding: 4px 0 6px;
  font-size: var(--fs-mini);
  line-height: 1.4;
}

.login-field {
  margin-bottom: 14px;
}

/* 忘记密码：手机号 + 发送验证码同排 */
.mobile-row {
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 8px;
  align-items: center;
}

.reset-back {
  margin-top: 12px;
  justify-content: center;
}

.code-btn {
  height: 44px;
  padding: 0 14px;
  border-radius: var(--radius-md);
  border: 1px solid var(--tn-200);
  background: var(--tn-0);
  color: var(--tn-700);
  font-size: var(--fs-mini);
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  transition: all 0.2s;

  &:hover:not(:disabled) {
    border-color: var(--tn-primary);
    color: var(--tn-primary);
  }

  &:disabled {
    cursor: not-allowed;
    color: var(--tn-400);
    background: var(--tn-50);
  }
}

.field-label {
  display: block;
  margin-bottom: 6px;
  color: var(--tn-800);
  font-size: var(--fs-body);
  font-weight: 600;

  i {
    margin-right: 3px;
    color: var(--tn-danger);
    font-style: normal;
  }
}

.input-icon {
  width: 15px;
  height: 15px;
  fill: none;
  stroke: var(--tn-400);
  stroke-width: 1.6;
}

.captcha-trigger {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  height: var(--tn-input-h);
  padding: 0 12px;
  border: 1px solid var(--tn-300);
  border-radius: var(--tn-radius-sm);
  background: var(--tn-100);
  color: var(--tn-600);
  font-family: var(--font);
  font-size: var(--fs-aux);
  cursor: pointer;
  box-sizing: border-box;
}

.captcha-action {
  color: var(--tn-primary);
  font-weight: 600;
}

.login-remember {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin: 2px 0 14px;
  font-size: var(--fs-body);
}

.forgot-link {
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--tn-primary);
  font-family: var(--font);
  font-size: var(--fs-aux);
  cursor: pointer;
}

.feedback {
  margin: 0 0 12px;
  font-size: var(--fs-aux);
}

.feedback--error {
  color: var(--tn-danger);
}

.feedback--info {
  color: var(--tn-info);
}

.login-submit-btn {
  width: 100%;
  height: var(--tn-input-h);
  font-size: var(--fs-body);
}

.form-note {
  margin: 16px 0 0;
  color: var(--tn-500);
  font-size: var(--fs-mini);
  line-height: 1.7;
  text-align: center;
}

.page-foot {
  margin-top: 28px;
  color: var(--tn-500);
  font-size: var(--fs-mini);
  text-align: center;
}

@media (max-width: 900px) {
  .login-frame {
    grid-template-columns: 1fr;
    min-height: 0;
  }

  .login-brand {
    min-height: 0;
    padding: 28px 28px 24px;
  }

  .brand-copy {
    padding: 24px 0 0;
  }

  .brand-points,
  .brand-foot {
    display: none;
  }

  .login-form-panel {
    min-height: 0;
    padding: 32px 28px 40px;
  }
}
</style>
