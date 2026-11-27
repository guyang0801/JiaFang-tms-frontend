<script lang="ts" setup>
// 企业新增/编辑抽屉（PRD V1.1：证照组顶部 + 营业执照 OCR 回填 DEC-CI-005；编码编辑态锁定 DEC-CI-003）
// 必填校验唯一来源是 formRules；字段必须带 prop 注册，否则 validate() 空转（登录页 S6 事故口径）
// 省市区走 AreaSelect（项目铁律：三级 cascader，行政区划菜单为唯一事实源）
// logo/营业执照走登记件 TnUpload（内核 UploadFile/infra 文件服务）；OCR 走存量 AI 文字识别 OcrApi（未配置模型时降级提示）
import { computed, nextTick, reactive, ref, watch } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnDialog } from '@/components/TnDialog'
import { TnDrawer } from '@/components/TnDrawer'
import { TnForm } from '@/components/TnForm'
import { TnFormSection } from '@/components/TnFormSection'
import { TnInput } from '@/components/TnInput'
import { TnUpload } from '@/components/TnUpload'
import AreaSelect from '../area/components/AreaSelect.vue'
import { OcrApi } from '@/api/ai/ocr'
import * as CompanyInfoApi from '@/api/system/company-info'
import { useDirtyCheck } from '@/hooks/web/useDirtyCheck'

defineOptions({ name: 'SystemCompanyInfoForm' })

const message = useMessage()
const emit = defineEmits(['success'])

const visible = ref(false)
const submitting = ref(false)
const formType = ref<'create' | 'update'>('create')

const defaultForm = () => ({
  id: undefined as number | undefined,
  name: '',
  code: '',
  shortName: '',
  creditCode: '',
  legalPerson: '',
  areaId: undefined as number | undefined,
  address: '',
  contactName: '',
  contactPhone: '',
  contactEmail: '',
  logoUrl: '',
  licenseUrl: '',
  introduction: '',
  remark: ''
})

const form = reactive<any>(defaultForm())
const dirty = useDirtyCheck(() => form)

const isEdit = computed(() => formType.value === 'update')
const dialogTitle = computed(() => (isEdit.value ? '编辑企业档案' : '新增企业档案'))

// 契约 required=true：企业名称 / 企业编码；电话/邮箱按 PRD §12 做格式校验
const formRules = reactive({
  name: [{ required: true, message: '请输入企业名称', trigger: 'blur' }],
  code: [{ required: true, message: '请输入企业编码', trigger: 'blur' }],
  contactPhone: [
    {
      pattern: /^1[3-9]\d{9}$|^0\d{2,3}-?\d{7,8}$/,
      message: '请输入正确的手机号或座机号',
      trigger: 'blur'
    }
  ],
  contactEmail: [
    { type: 'email', message: '请输入正确的邮箱地址', trigger: 'blur' }
  ]
})

// 必填只由 formRules 声明（DESIGN §五：单一来源，TnForm 从 rules 派生红星）
// V1.1：证照信息为第一组（营业执照在最上），基本信息第二，联系方式第三
const licenseFields = [
  { key: 'licenseUrl', label: '营业执照', span: 2, help: '上传后自动 OCR 识别并回填企业名称、统一社会信用代码（仅回填空字段）' },
  { key: 'logoUrl', label: '企业 logo', span: 2, help: '选填，1 张；png/jpg，用于展示标识' }
] as any[]

const baseFields = [
  { key: 'name', label: '企业名称', help: '主体正式抬头，用于单据与对外展示' },
  { key: 'code', label: '企业编码', help: '全局唯一，保存后不可修改；P1 单据编号规则「公司」段取值来源' },
  { key: 'shortName', label: '企业简称', help: '选填，界面紧凑展示用' },
  { key: 'creditCode', label: '统一社会信用代码', help: '选填，合规与开票场景的主体识别' },
  { key: 'legalPerson', label: '法定代表人', help: '选填，合规存档' },
  { key: 'introduction', label: '企业简介', span: 2, help: '选填，不超过 500 字' },
  { key: 'remark', label: '备注', span: 2, help: '选填，不超过 200 字' }
] as any[]

const contactFields = [
  { key: 'areaId', label: '所在省市区' },
  { key: 'address', label: '详细地址' },
  { key: 'contactName', label: '联系人' },
  { key: 'contactPhone', label: '联系电话' },
  { key: 'contactEmail', label: '联系邮箱' }
] as any[]

const licenseFormRef = ref()
const baseFormRef = ref()
const contactFormRef = ref()

/* ---------- 营业执照 OCR 识别（DEC-CI-005）：上传成功 → 存量 OcrApi → 正则提取回填空字段 ---------- */
type OcrState = 'idle' | 'running' | 'done' | 'failed' | 'unconfigured'
const ocrState = ref<OcrState>('idle')
const ocrHint = ref('')
let hydrating = false // 打开抽屉回显时跳过 OCR，避免存量证照被重复识别

const CREDIT_CODE_RE = /\b[0-9A-HJ-NPQRTUWXY]{18}\b/
const NAME_LINE_RE = /名\s*称\s*[：:]?\s*([\u4e00-\u9fa5（(][\u4e00-\u9fa5（）()A-Za-z0-9·]*)/

const extractCreditCode = (text: string) => {
  const all = text.match(new RegExp(CREDIT_CODE_RE.source, 'g')) || []
  // 营业执照信用代码以 91（企业法人）开头优先
  return all.find((c) => c.startsWith('91')) || all[0] || ''
}

const extractName = (text: string) => {
  const m = text.match(NAME_LINE_RE)
  return m?.[1]?.trim() || ''
}

const runLicenseOcr = async (fileUrl: string) => {
  ocrState.value = 'running'
  ocrHint.value = '正在识别营业执照…'
  // 模型列表接口异常（如 AI 功能未开启）与空列表同归为"未配置"，走降级提示（DEC-CI-005）
  let models: any[] = []
  try {
    models = (await OcrApi.getOcrModelList()) || []
  } catch {
    models = []
  }
  if (!models.length) {
    ocrState.value = 'unconfigured'
    ocrHint.value = '未配置 OCR 识别模型，请手动填写企业名称与统一社会信用代码。'
    return
  }
  try {
    const record = await OcrApi.recognizeOcr({ modelId: models[0].id, fileUrl })
    const text = record?.originalText || ''
    if (!text) {
      ocrState.value = 'failed'
      ocrHint.value = '识别结果为空，请手动填写企业名称与统一社会信用代码。'
      return
    }
    const filled: string[] = []
    const creditCode = extractCreditCode(text)
    if (creditCode && !form.creditCode) {
      form.creditCode = creditCode
      filled.push('统一社会信用代码')
    }
    const name = extractName(text)
    if (name && !form.name) {
      form.name = name
      filled.push('企业名称')
    }
    if (filled.length) {
      ocrState.value = 'done'
      ocrHint.value = `识别成功，已回填：${filled.join('、')}。`
      message.success(`营业执照识别成功，已回填${filled.join('、')}`)
    } else {
      ocrState.value = 'done'
      ocrHint.value = '识别完成，名称/信用代码已有值未覆盖，可对照证照修正。'
    }
  } catch {
    ocrState.value = 'failed'
    ocrHint.value = 'OCR 识别失败，请手动填写企业名称与统一社会信用代码。'
  }
}

watch(
  () => form.licenseUrl,
  (val, old) => {
    if (hydrating) return
    if (!val) {
      ocrState.value = 'idle'
      ocrHint.value = ''
      return
    }
    if (val === old) return
    runLicenseOcr(val)
  }
)

/** 打开抽屉：create 新增 / update 编辑（编码锁定；回显不触发 OCR） */
const open = (type: 'create' | 'update', row?: any) => {
  formType.value = type
  hydrating = true
  Object.assign(form, defaultForm())
  ocrState.value = 'idle'
  ocrHint.value = ''
  if (type === 'update' && row) {
    Object.assign(form, {
      id: row.id,
      name: row.name,
      code: row.code,
      shortName: row.shortName || '',
      creditCode: row.creditCode || '',
      legalPerson: row.legalPerson || '',
      areaId: row.areaId || undefined,
      address: row.address || '',
      contactName: row.contactName || '',
      contactPhone: row.contactPhone || '',
      contactEmail: row.contactEmail || '',
      logoUrl: row.logoUrl || '',
      licenseUrl: row.licenseUrl || '',
      introduction: row.introduction || '',
      remark: row.remark || ''
    })
  }
  dirty.snapshot()
  visible.value = true
  nextTick(() => {
    hydrating = false
  })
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

/* ---------- 提交：三组表单逐一校验，全部通过才发请求 ---------- */
const submit = async () => {
  const results = await Promise.all(
    [licenseFormRef.value, baseFormRef.value, contactFormRef.value].map((ref) =>
      ref?.validate().catch(() => false)
    )
  )
  if (results.some((ok) => !ok)) return
  submitting.value = true
  try {
    if (isEdit.value) {
      await CompanyInfoApi.updateCompanyInfo(form as any)
      message.success('企业档案已更新')
    } else {
      await CompanyInfoApi.createCompanyInfo(form as any)
      message.success('企业档案已创建')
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
        <p>企业档案为全局数据（不分租户），仅集团管理员可维护；企业编码保存后不可修改。</p>
      </div>

      <TnFormSection title="证照信息" description="营业执照上传与 OCR 识别（DEC-CI-005）" index="01">
        <TnForm
          ref="licenseFormRef"
          :model="form"
          :rules="formRules"
          :fields="licenseFields"
          :column-count="2"
          label-position="top"
        >
          <template #licenseUrl>
            <div class="form-field" data-token="licenseUrl">
              <TnUpload v-model="form.licenseUrl" :limit="1" :file-type="['png', 'jpg', 'jpeg', 'pdf']" />
              <p v-if="ocrHint" class="ocr-hint" :class="'ocr-hint--' + ocrState">{{ ocrHint }}</p>
            </div>
          </template>
          <template #logoUrl>
            <div class="form-field" data-token="logoUrl">
              <TnUpload v-model="form.logoUrl" :limit="1" :file-type="['png', 'jpg', 'jpeg']" />
            </div>
          </template>
        </TnForm>
      </TnFormSection>

      <TnFormSection title="基本信息" description="主体身份与合规识别" index="02">
        <TnForm
          ref="baseFormRef"
          :model="form"
          :rules="formRules"
          :fields="baseFields"
          :column-count="2"
          label-position="top"
        >
          <template #name>
            <div class="form-field" data-token="name">
              <TnInput v-model="form.name" :maxlength="80" show-word-limit placeholder="请输入企业全称" clearable />
            </div>
          </template>
          <template #code>
            <div class="form-field" data-token="code">
              <TnInput
                v-model="form.code"
                :disabled="isEdit"
                :maxlength="32"
                show-word-limit
                placeholder="如 JHQY-001"
                clearable
              />
            </div>
          </template>
          <template #shortName>
            <div class="form-field" data-token="shortName">
              <TnInput v-model="form.shortName" :maxlength="40" show-word-limit placeholder="请输入企业简称" clearable />
            </div>
          </template>
          <template #creditCode>
            <div class="form-field" data-token="creditCode">
              <TnInput
                v-model="form.creditCode"
                :maxlength="18"
                show-word-limit
                placeholder="18 位统一社会信用代码"
                clearable
              />
            </div>
          </template>
          <template #legalPerson>
            <div class="form-field" data-token="legalPerson">
              <TnInput v-model="form.legalPerson" :maxlength="30" placeholder="请输入法定代表人" clearable />
            </div>
          </template>
          <template #introduction>
            <div class="form-field" data-token="introduction">
              <TnInput
                v-model="form.introduction"
                type="textarea"
                :rows="4"
                :maxlength="500"
                show-word-limit
                placeholder="选填，不超过 500 字"
              />
            </div>
          </template>
          <template #remark>
            <div class="form-field" data-token="remark">
              <TnInput
                v-model="form.remark"
                type="textarea"
                :rows="3"
                :maxlength="200"
                show-word-limit
                placeholder="选填，不超过 200 字"
              />
            </div>
          </template>
        </TnForm>
      </TnFormSection>

      <TnFormSection title="联系方式" description="所在区域与对外联系" index="03">
        <TnForm
          ref="contactFormRef"
          :model="form"
          :rules="formRules"
          :fields="contactFields"
          :column-count="2"
          label-position="top"
        >
          <template #areaId>
            <div class="form-field" data-token="areaId">
              <AreaSelect v-model="form.areaId" placeholder="请选择所在省市区" />
            </div>
          </template>
          <template #address>
            <div class="form-field" data-token="address">
              <TnInput v-model="form.address" :maxlength="120" show-word-limit placeholder="请输入详细地址" clearable />
            </div>
          </template>
          <template #contactName>
            <div class="form-field" data-token="contactName">
              <TnInput v-model="form.contactName" :maxlength="20" placeholder="请输入联系人" clearable />
            </div>
          </template>
          <template #contactPhone>
            <div class="form-field" data-token="contactPhone">
              <TnInput v-model="form.contactPhone" :maxlength="20" placeholder="手机或座机" clearable />
            </div>
          </template>
          <template #contactEmail>
            <div class="form-field" data-token="contactEmail">
              <TnInput v-model="form.contactEmail" :maxlength="50" placeholder="请输入联系邮箱" clearable />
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

.ocr-hint {
  margin: 6px 0 0;
  color: var(--tn-600);
  font-size: var(--fs-aux);
  line-height: 1.6;

  &.ocr-hint--done {
    color: var(--tn-success, #22a85c);
  }

  &.ocr-hint--failed,
  &.ocr-hint--unconfigured {
    color: var(--tn-warning, #d48806);
  }

  &.ocr-hint--running {
    color: var(--tn-primary);
  }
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
