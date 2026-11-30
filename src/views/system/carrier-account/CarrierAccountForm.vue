<script lang="ts" setup>
// 承运商账号新增/编辑抽屉（PRD §10 D1：三段式表单抽屉，编辑时账号只读）
// 单组即可（PRD §6 表单抽屉分组口径）；必填校验由 index.vue 的 formRules 传入，
// TnForm fields 必须带 prop 注册，否则 validate() 空转（2026-11-26 登录页事故口径）
// 表单不含组织/岗位/邮箱（DEC-CA-002/003）：账号固定挂当前租户根组织
import { computed, reactive, ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnDatePicker } from '@/components/TnDatePicker'
import { TnDialog } from '@/components/TnDialog'
import { TnDrawer } from '@/components/TnDrawer'
import { TnForm } from '@/components/TnForm'
import { TnFormSection } from '@/components/TnFormSection'
import { TnInput } from '@/components/TnInput'
import { TnSelect } from '@/components/TnSelect'
import * as CarrierAccountApi from '@/api/system/carrier-account'
import { useDirtyCheck } from '@/hooks/web/useDirtyCheck'

defineOptions({ name: 'SystemCarrierAccountForm' })

const props = withDefaults(
  defineProps<{
    rules?: Record<string, any[]>
    roleOptions?: { label: string; value: number }[]
  }>(),
  { rules: () => ({}), roleOptions: () => [] }
)

const message = useMessage()
const emit = defineEmits(['success'])

const visible = ref(false)
const submitting = ref(false)
const formType = ref<'create' | 'update'>('create')

// 角色选项由页面注入（S5 起走真接口 /system/role/simple-list）
const roleOptionList = computed(() => props.roleOptions || [])
const statusOptions = [
  { label: '启用', value: 0 },
  { label: '停用', value: 1 }
]

// 到期日空 = 长期有效（PRD §12 默认值口径）
const defaultForm = () => ({
  id: undefined as number | undefined,
  username: '',
  nickname: '',
  mobile: '',
  carrierName: '',
  roleIds: [] as number[],
  expireTime: '',
  status: 0
})

const form = reactive<any>(defaultForm())
const dirty = useDirtyCheck(() => form, { ignore: ['id'] })

const isEdit = computed(() => formType.value === 'update')
const dialogTitle = computed(() => (isEdit.value ? '编辑承运商账号' : '新增承运商账号'))

// 创建时到期日不得早于今天；编辑保留历史到期日（过去日期可读、不强制改）
const todayText = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
const disabledPastDate = (date: Date) => {
  if (isEdit.value) return false
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return date.getTime() < today.getTime()
}

const formFields = [
  { key: 'username', label: '账号' },
  { key: 'nickname', label: '姓名' },
  { key: 'mobile', label: '手机号' },
  { key: 'carrierName', label: '承运商名称' },
  { key: 'roleIds', label: '角色', slot: 'role_ids' },
  { key: 'status', label: '状态', slot: 'status' },
  { key: 'expireTime', label: '到期日', slot: 'expire_time' }
]

const formRef = ref()

/** 打开抽屉：create 新增 / update 编辑（编辑时账号只读） */
const open = (type: 'create' | 'update', row?: any) => {
  formType.value = type
  Object.assign(form, defaultForm())
  if (type === 'update' && row) {
    Object.assign(form, {
      id: row.id,
      username: row.username,
      nickname: row.nickname,
      mobile: row.mobile,
      carrierName: row.carrier_name,
      roleIds: [...(row.role_ids || [])],
      expireTime: row.expire_time || '',
      status: row.status
    })
  }
  dirty.snapshot()
  visible.value = true
}
defineExpose({ open })

/* ---------- 脏检查二次确认（PRD §6：未保存离开拦截，统一走 TnDialog） ---------- */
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

/* ---------- 提交：账号/角色一次保存（DEC-014 只挂角色，角色随表单提交） ---------- */
const submit = async () => {
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  // 日期选择器禁选过去日期，仍拦截手动输入的过期日期（编辑态不受限）
  if (!isEdit.value && form.expireTime && form.expireTime < todayText()) {
    message.error('到期日不能早于今天')
    return
  }
  submitting.value = true
  try {
    const payload = {
      // 文本字段提交前统一 trim（空白校验在 rules，trim 后落库）
      username: String(form.username ?? '').trim(),
      nickname: String(form.nickname ?? '').trim(),
      mobile: String(form.mobile ?? '').trim(),
      carrierName: String(form.carrierName ?? '').trim(),
      roleIds: (form.roleIds || []).map(Number),
      status: form.status,
      // 空 = 长期有效（PRD §12：到期日选填，留空即长期）
      expireTime: form.expireTime || ''
    }
    if (isEdit.value) {
      await CarrierAccountApi.updateCarrierAccount({ ...payload, id: form.id } as any)
      message.success('承运商账号已更新')
    } else {
      await CarrierAccountApi.createCarrierAccount({ ...payload, accountType: 2 } as any)
      message.success('承运商账号已创建；初始密码沿用全局配置，首登后自行改密')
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
        <p>账号全局唯一、建后不可改；账号固定归属当前公司（租户）名下，不选组织；到期日留空即长期有效。</p>
      </div>

      <TnFormSection title="账号信息" description="登录账号、联系方式与授权有效期" index="01">
        <TnForm
          ref="formRef"
          :model="form"
          :rules="props.rules"
          :fields="formFields"
          :column-count="2"
          label-position="top"
        >
          <template #username>
            <div class="form-field" data-token="username">
              <TnInput
                v-model="form.username"
                :disabled="isEdit"
                :maxlength="30"
                show-word-limit
                placeholder="全局唯一，建后不可改"
                clearable
              />
            </div>
          </template>
          <template #nickname>
            <div class="form-field" data-token="nickname">
              <TnInput v-model="form.nickname" :maxlength="30" show-word-limit placeholder="请输入姓名" clearable />
            </div>
          </template>
          <template #mobile>
            <div class="form-field" data-token="mobile">
              <TnInput v-model="form.mobile" :maxlength="11" placeholder="11 位手机号" clearable />
            </div>
          </template>
          <template #carrierName>
            <div class="form-field" data-token="carrier_name">
              <TnInput v-model="form.carrierName" :maxlength="64" placeholder="请输入承运商名称" clearable />
            </div>
          </template>
          <template #role_ids>
            <div class="form-field" data-token="role_ids">
              <TnSelect v-model="form.roleIds" :options="roleOptionList" multiple placeholder="请选择角色（决定承运商端可见范围）" clearable />
            </div>
          </template>
          <template #status>
            <div class="form-field" data-token="status">
              <TnSelect v-model="form.status" :options="statusOptions" placeholder="请选择状态" />
            </div>
          </template>
          <template #expire_time>
            <div class="form-field" data-token="expire_time">
              <TnDatePicker
                v-model="form.expireTime"
                type="date"
                value-format="YYYY-MM-DD"
                placeholder="留空 = 长期有效"
                :disabled-date="disabledPastDate"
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
