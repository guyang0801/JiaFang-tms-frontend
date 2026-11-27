<script lang="ts" setup>
// 租户新增/编辑抽屉（PRD §4/§5：右侧抽屉、两组「基本信息 / 租户配置」）
// 必填校验走 TnForm fields 模式：字段必须带 prop 注册，否则 validate() 空转（登录页 S6 事故口径）
import { computed, reactive, ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnDatePicker } from '@/components/TnDatePicker'
import { TnDialog } from '@/components/TnDialog'
import { TnDrawer } from '@/components/TnDrawer'
import { TnForm } from '@/components/TnForm'
import { TnFormSection } from '@/components/TnFormSection'
import { TnInput } from '@/components/TnInput'
import { TnInputNumber } from '@/components/TnInputNumber'
import { TnSelect } from '@/components/TnSelect'
import * as TenantApi from '@/api/system/tenant'
import { useDirtyCheck } from '@/hooks/web/useDirtyCheck'
import { formatDate } from '@/utils/formatTime'
import { defaultPackageId, ensurePackageOptions, packageOptions } from './tenant-options'

defineOptions({ name: 'SystemTenantForm' })

const message = useMessage()
const emit = defineEmits(['success'])

const visible = ref(false)
const submitting = ref(false)
const formType = ref<'create' | 'update'>('create')

const defaultForm = () => ({
  id: undefined as number | undefined,
  code: '',
  name: '',
  contactName: '',
  contactMobile: '',
  // 新增时的默认套餐在 open() 里按加载到的启用套餐赋值（DEC-010 优先「分公司套餐」），不写死自增 id
  packageId: undefined as number | undefined,
  status: 0,
  accountCount: 500,
  expireTime: '2099-12-31',
  remark: '',
  adminUsername: '',
  password: ''
})

const form = reactive<any>(defaultForm())
const dirty = useDirtyCheck(() => form, { ignore: ['password'] })

const isEdit = computed(() => formType.value === 'update')
const dialogTitle = computed(() => (isEdit.value ? '编辑租户' : '新增租户'))

// rules 是必填判据的唯一来源（契约 required=true：编码/名称/联系人/手机/套餐/管理员账号）
const formRules = reactive({
  code: [{ required: true, message: '请输入租户编码', trigger: 'blur' }],
  name: [{ required: true, message: '请输入租户名称', trigger: 'blur' }],
  contactName: [{ required: true, message: '请输入联系人', trigger: 'blur' }],
  contactMobile: [
    { required: true, message: '请输入联系手机', trigger: 'blur' },
    { pattern: /^1\d{10}$/, message: '联系手机须为 11 位数字', trigger: 'blur' }
  ],
  packageId: [{ required: true, message: '请选择租户套餐', trigger: 'change' }],
  adminUsername: [
    { required: true, message: '请输入管理员账号', trigger: 'blur' },
    // 与后端 TenantSaveReqVO.username 的 ^[a-zA-Z0-9]{4,30}$ 口径一致（S6 冒烟实测发现的规则不一致缺陷）
    { pattern: /^[a-zA-Z0-9]{4,30}$/, message: '管理员账号须为 4~30 位数字或字母，不含下划线等符号', trigger: 'blur' }
  ]
})

// 必填只由 formRules 声明（DESIGN §五：单一来源，TnForm 从 rules 派生红星），fields 不再写 required
const baseFields = computed(() => {
  const fields = [
    { key: 'code', label: '租户编码', help: '登录标识，建后只读，如 JH-TJ-001；删除不回收' },
    { key: 'name', label: '租户名称', help: '分公司全称，唯一' },
    { key: 'contactName', label: '联系人' },
    { key: 'contactMobile', label: '联系手机', help: '接收初始密码与租户编码短信' },
    { key: 'packageId', label: '租户套餐' }
  ] as any[]
  if (!isEdit.value) {
    fields.push({ key: 'adminUsername', label: '管理员账号', help: '租户内唯一，4~30 位数字或字母，如 jhtj001' })
  }
  return fields
})

const configFields = [
  { key: 'accountCount', label: '账号额度', help: '该租户开号上限，默认 500' },
  { key: 'expireTime', label: '过期时间', help: '默认 2099-12-31（长期）' },
  { key: 'remark', label: '备注', span: 2, help: '不超过 200 字' }
]

const baseFormRef = ref()
const configFormRef = ref()

/** 打开抽屉：create 新增 / update 编辑（编辑时编码只读，管理员账号不再展示） */
const open = async (type: 'create' | 'update', row?: any) => {
  formType.value = type
  Object.assign(form, defaultForm())
  if (type === 'create') {
    // 套餐下拉来自 tenant_package 表（只含启用），先加载再赋默认值
    await ensurePackageOptions()
    form.packageId = defaultPackageId()
  }
  if (type === 'update' && row) {
    Object.assign(form, {
      id: row.id,
      code: row.code,
      name: row.name,
      contactName: row.contactName,
      contactMobile: row.contactMobile,
      packageId: row.packageId,
      status: row.status,
      accountCount: row.accountCount,
      // 列表返回毫秒时间戳，回填日期选择器前归一
      expireTime: row.expireTime ? formatDate(row.expireTime, 'YYYY-MM-DD') : '2099-12-31',
      remark: row.remark || '',
      adminUsername: ''
    })
  }
  dirty.snapshot()
  visible.value = true
}
defineExpose({ open })

/* ---------- 脏检查二次确认（PRD §8：未保存离开拦截，统一走 useDirtyCheck.guard） ---------- */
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
  const results = await Promise.all([
    baseFormRef.value?.validate().catch(() => false),
    configFormRef.value?.validate().catch(() => false)
  ])
  if (!results.every(Boolean)) return
  submitting.value = true
  try {
    if (isEdit.value) {
      await TenantApi.updateTenant(form as any)
      message.success('租户已更新')
    } else {
      const password = form.password || Math.random().toString(36).slice(2, 10)
      await TenantApi.createTenant({ ...form, username: form.adminUsername, password } as any)
      message.success('租户已创建，初始密码已发送至联系手机')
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
        <p>创建后系统将自动生成管理员账号，并按所选套餐授权菜单；租户编码创建后不可修改。</p>
      </div>

      <TnFormSection title="基本信息" description="租户身份、套餐与联系人" index="01">
      <TnForm
        ref="baseFormRef"
        :model="form"
        :rules="formRules"
        :fields="baseFields"
        :column-count="2"
        label-position="top"
      >
        <template #code>
          <div class="form-field" data-token="tenantCode">
            <TnInput
              v-model="form.code"
              :disabled="isEdit"
              :maxlength="32"
              show-word-limit
              placeholder="如 JH-TJ-001"
              clearable
            />
          </div>
        </template>
        <template #name>
          <div class="form-field" data-token="name">
            <TnInput
              v-model="form.name"
              :maxlength="40"
              show-word-limit
              placeholder="请输入分公司全称"
              clearable
            />
          </div>
        </template>
        <template #contactName>
          <div class="form-field" data-token="contactName">
            <TnInput
              v-model="form.contactName"
              :maxlength="20"
              show-word-limit
              placeholder="请输入联系人"
              clearable
            />
          </div>
        </template>
        <template #contactMobile>
          <div class="form-field" data-token="contactMobile">
            <TnInput
              v-model="form.contactMobile"
              :maxlength="11"
              placeholder="请输入 11 位联系手机"
              clearable
            />
          </div>
        </template>
        <template #packageId>
          <div class="form-field" data-token="packageId">
            <TnSelect
              v-model="form.packageId"
              :options="packageOptions"
              placeholder="请选择租户套餐"
            />
          </div>
        </template>
        <template #adminUsername>
          <div class="form-field" data-token="adminUsername">
            <TnInput
              v-model="form.adminUsername"
              :maxlength="30"
              show-word-limit
              placeholder="请输入管理员账号"
              clearable
            />
          </div>
        </template>
      </TnForm>
      </TnFormSection>

      <TnFormSection title="租户配置" description="账号额度、有效期与备注" index="02">
      <TnForm
        ref="configFormRef"
        :model="form"
        :rules="formRules"
        :fields="configFields"
        :column-count="2"
        label-position="top"
      >
        <template #accountCount>
          <div class="form-field" data-token="accountCount">
            <TnInputNumber v-model="form.accountCount" :min="0" controls-position="right" />
          </div>
        </template>
        <template #expireTime>
          <div class="form-field" data-token="expireTime">
            <TnDatePicker v-model="form.expireTime" type="date" value-format="YYYY-MM-DD" />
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
