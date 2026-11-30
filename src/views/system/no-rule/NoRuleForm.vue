<script lang="ts" setup>
// 单据编号规则新增/编辑抽屉（PRD §12 字段字典；DEC-NR-001 段序固定、DEC-NR-004 本期锁 BILL）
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
import * as NoRuleApi from '@/api/system/no-rule'
import { useDirtyCheck } from '@/hooks/web/useDirtyCheck'

defineOptions({ name: 'SystemNoRuleForm' })

const message = useMessage()
const emit = defineEmits(['success'])

const visible = ref(false)
const submitting = ref(false)
const formType = ref<'create' | 'update'>('create')
const previewText = ref('')

const defaultForm = () => ({
  id: undefined as number | undefined,
  code: '',
  name: '',
  ruleType: 'BILL',
  includeCompany: 1,
  prefix: '',
  dateFormat: 'yyyyMMdd',
  separator: 'none',
  serialDigits: 4,
  status: 0,
  remark: ''
})

const form = reactive<any>(defaultForm())
const dirty = useDirtyCheck(() => form)

const isEdit = computed(() => formType.value === 'update')
const dialogTitle = computed(() => (isEdit.value ? '编辑编号规则' : '新增编号规则'))

// 契约 required=true：单据类型编码/名称/规则类型/含公司段/前缀/日期格式/流水位数/状态
const formRules = reactive({
  code: [{ required: true, message: '请输入单据类型编码', trigger: 'blur' }],
  name: [{ required: true, message: '请输入单据类型名称', trigger: 'blur' }],
  ruleType: [{ required: true, message: '请选择规则类型', trigger: 'change' }],
  includeCompany: [{ required: true, message: '请选择是否含公司段', trigger: 'change' }],
  prefix: [
    { required: true, message: '请输入编号前缀', trigger: 'blur' },
    { pattern: /^[A-Za-z0-9]{1,10}$/, message: '前缀为 1~10 位字母或数字', trigger: 'blur' }
  ],
  dateFormat: [{ required: true, message: '请选择日期格式', trigger: 'change' }],
  serialDigits: [{ required: true, message: '请填写流水位数', trigger: 'change' }],
  status: [{ required: true, message: '请选择状态', trigger: 'change' }]
})

// 必填只由 formRules 声明（DESIGN §五：单一来源，TnForm 从 rules 派生红星）
const formFields = [
  { key: 'code', label: '单据类型编码', help: '业务模块取号的身份键，建成后不可修改；如 TMS_ORDER' },
  { key: 'name', label: '单据类型名称', help: '规则管哪类单据，如 订单编号规则' },
  { key: 'ruleType', label: '规则类型', help: '本期仅单据编号；实体编码规则为预留扩展（DEC-NR-004）' },
  { key: 'includeCompany', label: '含公司段', help: '编号首段拼公司（租户）编码，多分公司建议开启' },
  { key: 'prefix', label: '编号前缀', help: '1~10 位字母或数字，如 DD / YD' },
  { key: 'dateFormat', label: '日期格式', help: '同时决定流水重置周期：日清 / 月清 / 年清' },
  { key: 'separator', label: '分隔符', help: '段间分隔，提升可读性；选无则各段直连' },
  { key: 'serialDigits', label: '流水位数', help: '3~8 位，流水不足左补 0；超出位数按实际位数展示' },
  { key: 'status', label: '状态', help: '停用后该类型新单取号报明确错误' },
  { key: 'remark', label: '备注', span: 2, help: '选填，记录规则调整原因' }
] as any[]

const ruleTypeOptions = [{ label: '单据编号', value: 'BILL' }]
const includeCompanyOptions = [
  { label: '含公司段', value: 1 },
  { label: '不含', value: 0 }
]
const dateFormatOptions = [
  { label: 'yyyyMMdd（每日重置）', value: 'yyyyMMdd' },
  { label: 'yyyyMM（每月重置）', value: 'yyyyMM' },
  { label: 'yyyy（每年重置）', value: 'yyyy' }
]
const separatorOptions = [
  { label: '无分隔符', value: 'none' },
  { label: '-（连字符）', value: '-' }
]
const statusOptions = [
  { label: '启用', value: 0 },
  { label: '停用', value: 1 }
]

const formRef = ref()
const previewing = ref(false)

/** 预览下一个编号：只读接口，不动流水（PRD §5 默认小项） */
const handlePreview = async () => {
  const ok = await formRef.value?.validate().catch(() => false)
  if (!ok) {
    message.warning('请先补全必填项再预览')
    return
  }
  previewing.value = true
  try {
    const data = await NoRuleApi.previewNoRule({
      code: form.code,
      includeCompany: form.includeCompany,
      prefix: form.prefix,
      dateFormat: form.dateFormat,
      separator: form.separator,
      serialDigits: form.serialDigits
    })
    previewText.value = data?.preview || '-'
  } catch {
    previewText.value = ''
  } finally {
    previewing.value = false
  }
}

/** 打开抽屉：create 新增 / update 编辑（编辑态锁定 code 与 ruleType，DEC-NR-003/004） */
const open = (type: 'create' | 'update', row?: any) => {
  formType.value = type
  Object.assign(form, defaultForm())
  previewText.value = ''
  if (type === 'update' && row) {
    Object.assign(form, {
      id: row.id,
      code: row.code,
      name: row.name,
      ruleType: row.ruleType || 'BILL',
      includeCompany: Number(row.includeCompany ?? 1),
      prefix: row.prefix,
      dateFormat: row.dateFormat,
      separator: row.separator || 'none',
      serialDigits: Number(row.serialDigits ?? 4),
      status: row.status,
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
      await NoRuleApi.updateNoRule(form as any)
      message.success('规则已更新（仅对新单生效，历史单号不变）')
    } else {
      await NoRuleApi.createNoRule(form as any)
      message.success('规则已创建')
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
        <p>编号固定四段：公司段? + 前缀 + 日期段 + 流水段，示例 JH-DD-20261127-0001；修改规则仅对新单生效，历史单号不回刷。</p>
      </div>

      <TnFormSection title="规则信息" description="类型、前缀、日期格式与流水" index="01">
        <TnForm
          ref="formRef"
          :model="form"
          :rules="formRules"
          :fields="formFields"
          :column-count="2"
          label-position="top"
        >
          <template #code>
            <div class="form-field" data-token="code">
              <TnInput
                v-model="form.code"
                :maxlength="64"
                :disabled="isEdit"
                show-word-limit
                placeholder="如 TMS_ORDER"
                clearable
              />
            </div>
          </template>
          <template #name>
            <div class="form-field" data-token="name">
              <TnInput v-model="form.name" :maxlength="64" show-word-limit placeholder="请输入单据类型名称" clearable />
            </div>
          </template>
          <template #ruleType>
            <div class="form-field" data-token="ruleType">
              <TnSelect v-model="form.ruleType" :options="ruleTypeOptions" :disabled="isEdit" placeholder="请选择规则类型" />
            </div>
          </template>
          <template #includeCompany>
            <div class="form-field" data-token="includeCompany">
              <TnSelect v-model="form.includeCompany" :options="includeCompanyOptions" placeholder="请选择" />
            </div>
          </template>
          <template #prefix>
            <div class="form-field" data-token="prefix">
              <TnInput v-model="form.prefix" :maxlength="10" show-word-limit placeholder="如 DD / YD" clearable />
            </div>
          </template>
          <template #dateFormat>
            <div class="form-field" data-token="dateFormat">
              <TnSelect v-model="form.dateFormat" :options="dateFormatOptions" placeholder="请选择日期格式" />
            </div>
          </template>
          <template #separator>
            <div class="form-field" data-token="separator">
              <TnSelect v-model="form.separator" :options="separatorOptions" placeholder="请选择分隔符" />
            </div>
          </template>
          <template #serialDigits>
            <div class="form-field" data-token="serialDigits">
              <TnInputNumber v-model="form.serialDigits" :min="3" :max="8" controls-position="right" />
            </div>
          </template>
          <template #status>
            <div class="form-field" data-token="status">
              <TnSelect v-model="form.status" :options="statusOptions" placeholder="请选择状态" />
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

      <!-- 取号预览：只读，不动流水（noRulePreview 门闩） -->
      <div class="preview-bar" data-gate="noRulePreview">
        <TnButton variant="primary" :loading="previewing" @click="handlePreview">预览下一个编号</TnButton>
        <span v-if="previewText" class="preview-text">{{ previewText }}</span>
        <span v-else class="preview-hint">补全必填项后点击预览，查看按当前规则生成的下一个编号</span>
      </div>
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

.preview-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 14px;
  padding: 12px 14px;
  border: 1px dashed var(--tn-300);
  border-radius: var(--tn-radius-md);
  background: var(--tn-050);
}

.preview-text {
  color: var(--tn-primary);
  font-size: var(--fs-body);
  font-weight: 600;
  letter-spacing: 0.5px;
}

.preview-hint {
  color: var(--tn-600);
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
