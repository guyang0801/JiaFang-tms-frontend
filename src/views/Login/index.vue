<script lang="ts" setup>
import { computed, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { TnButton } from '@/components/TnButton'
import { TnCheckbox } from '@/components/TnCheckbox'
import { TnForm } from '@/components/TnForm'
import { TnInput } from '@/components/TnInput'
import Verify from '../../components/Verifition/src/Verify.vue'
import * as LoginApi from '@/api/login'
import * as authUtil from '@/utils/auth'

defineOptions({ name: 'LoginPrototype' })

const { push } = useRouter()

const captchaEnabled = import.meta.env.VITE_APP_CAPTCHA_ENABLE === 'true'

const form = reactive({
  tenantName: '',
  username: '',
  password: '',
  captchaVerification: '',
  rememberMe: true
})

// 契约静态规则保留四个必填；实际校验用 effectiveRules（验证码由 Verify 弹层单独把关）
const loginRules = {
  tenantName: [{ required: true, message: '请输入分公司名称', trigger: 'blur' }],
  username: [{ required: true, message: '请输入账号', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }],
  captchaVerification: [{ required: true, message: '请完成滑块验证', trigger: 'change' }]
}

const effectiveRules = computed(() => ({
  ...loginRules,
  captchaVerification: [] as any[]
}))

const formRef = ref<any>()
const verifyRef = ref<any>()
const loading = ref(false)
const feedback = ref('')
const feedbackTone = ref<'error' | 'info'>('error')

const onForgot = () => {
  feedbackTone.value = 'info'
  feedback.value = '忘记密码请联系本单位管理员重置，本页不开放自助改密。'
}

const showCaptcha = () => {
  verifyRef.value?.show()
}

const describeError = (err: any) => {
  const msg = String(err?.msg || err?.message || err || '')
  if (msg.includes('租户') || msg.includes('tenant') || msg.includes('分公司')) return '分公司名称未找到，请核对后重试'
  if (msg.includes('验证码')) return '滑块验证未通过，请重试'
  if (msg.includes('锁定') || msg.includes('locked')) return '账号已锁定，请 30 分钟后再试'
  if (msg.includes('Bad credentials') || msg.includes('账号或密码')) return '账号或密码错误，请重试'
  return msg || '登录失败，请检查分公司名称、账号和密码'
}

const doLogin = async () => {
  loading.value = true
  try {
    const tenantId = await LoginApi.getTenantIdByName(form.tenantName)
    authUtil.setTenantId(String(tenantId))
    const token = await LoginApi.login({ ...form } as any)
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
                <span><b>安全可靠</b> · 分公司隔离，操作全程留痕</span>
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
        <header class="form-head">
          <h2 class="form-title">账号登录</h2>
          <p class="form-sub">使用分公司账号信息进入运输管理平台</p>
        </header>

        <TnForm
          ref="formRef"
          class="login-form"
          :model="form"
          :rules="effectiveRules"
          label-position="top"
          raw
          @submit="submit"
        >
          <div class="login-field" data-token="tenantName" data-gate="tenantResolve">
            <label class="field-label"><i>*</i>分公司名称</label>
            <TnInput v-model="form.tenantName" size="large" placeholder="请输入分公司名称" autocomplete="organization">
              <template #prefix>
                <svg viewBox="0 0 24 24" class="input-icon" aria-hidden="true">
                  <path d="M4 21V7l8-4 8 4v14M4 21h16M9 21v-5h6v5" />
                </svg>
              </template>
            </TnInput>
          </div>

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

          <div v-if="captchaEnabled" class="login-field captcha-field" data-token="captchaVerification">
            <label class="field-label"><i>*</i>安全验证</label>
            <button type="button" class="captcha-trigger" @click="showCaptcha">
              <span>{{ form.captchaVerification ? '验证通过，可登录' : '点击完成滑块验证' }}</span>
              <span class="captcha-action">{{ form.captchaVerification ? '已通过' : '验证' }}</span>
            </button>
          </div>
          <input v-model="form.captchaVerification" type="hidden" />

          <div class="login-remember" data-token="rememberMe" data-gate="rememberMe">
            <TnCheckbox v-model="form.rememberMe">记住登录信息</TnCheckbox>
            <button type="button" class="forgot-link" @click="onForgot">忘记密码?</button>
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
        </TnForm>

        <Verify
          v-if="captchaEnabled"
          ref="verifyRef"
          captchaType="blockPuzzle"
          :imgSize="{ width: '400px', height: '200px' }"
          mode="pop"
          @success="handleVerifySuccess"
        />

        <p class="form-note">承运商请使用挂靠分公司名称 + 账号 + 密码登录。</p>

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

.login-field {
  margin-bottom: 14px;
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
