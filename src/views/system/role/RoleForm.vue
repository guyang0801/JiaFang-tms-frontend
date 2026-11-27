<script lang="ts" setup>
// 角色新增/编辑抽屉（PRD §6 卡片2：md 档，基本信息一组；Q-R05/Q-R06 裁决口径）
// code 系统按名称拼音首字母＋3位序号生成、只读锁定，用户不填；保存后在独立入口分别配权限/成员（不做向导）
// 必填校验走 TnForm fields 模式：字段必须带 prop 注册，否则 validate() 空转（登录页 S6 事故口径）
import { computed, reactive, ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnDialog } from '@/components/TnDialog'
import { TnDrawer } from '@/components/TnDrawer'
import { TnForm } from '@/components/TnForm'
import { TnFormSection } from '@/components/TnFormSection'
import { TnInput } from '@/components/TnInput'
import { TnInputNumber } from '@/components/TnInputNumber'
import { TnSelect } from '@/components/TnSelect'
import * as RoleApi from '@/api/system/role'
import { useDirtyCheck } from '@/hooks/web/useDirtyCheck'
import { isBuiltinRole, STATUS_ENABLE, statusOptions } from './role-options'

defineOptions({ name: 'SystemRoleForm' })

const message = useMessage()
const emit = defineEmits(['success'])

const visible = ref(false)
const submitting = ref(false)
const formType = ref<'create' | 'update'>('create')

const defaultForm = () => ({
  id: undefined as number | undefined,
  name: '',
  code: '',
  sort: 0,
  status: STATUS_ENABLE,
  remark: ''
})

const form = reactive<any>(defaultForm())
const dirty = useDirtyCheck(() => form)

const isEdit = computed(() => formType.value === 'update')
const dialogTitle = computed(() => (isEdit.value ? '编辑角色' : '新增角色'))

// rules 是必填判据的唯一来源（契约 required=true：名称/显示顺序/状态；code 系统生成不校验）
const formRules = reactive({
  name: [
    { required: true, message: '请输入角色名称', trigger: 'blur' },
    { max: 30, message: '角色名称不超过 30 字', trigger: 'blur' }
  ],
  sort: [{ required: true, message: '请输入显示顺序', trigger: 'change' }],
  status: [{ required: true, message: '请选择状态', trigger: 'change' }]
})

// 必填只由 formRules 声明（DESIGN §五：单一来源，TnForm 从 rules 派生红星），fields 不再写 required
const baseFields = [
  { key: 'name', label: '角色名称', help: '显示名，≤30 字；系统据此生成角色标识' },
  { key: 'code', label: '角色标识', help: '系统按名称拼音首字母＋3位序号生成，建后锁定' },
  { key: 'sort', label: '显示顺序', help: '决定下拉/列表排序，默认 0' },
  { key: 'status', label: '状态', help: '默认启用；停用后挂该角色的账号权限不生效' },
  { key: 'remark', label: '备注', span: 2, help: '选填，不超过 500 字' }
]

const baseFormRef = ref()

/** 打开抽屉：create 新增 / update 编辑（内置角色禁改基本信息，code 恒只读） */
const open = (type: 'create' | 'update', row?: any) => {
  formType.value = type
  Object.assign(form, defaultForm())
  if (type === 'update' && row) {
    if (isBuiltinRole(row)) {
      message.warning('内置角色禁改基本信息，可通过「菜单权限/数据权限」单独调整授权')
      return
    }
    Object.assign(form, {
      id: row.id,
      name: row.name,
      code: row.code,
      sort: row.sort ?? 0,
      status: row.status,
      remark: row.remark || ''
    })
  }
  dirty.snapshot()
  visible.value = true
}
defineExpose({ open })

/* ---------- 脏检查二次确认（PRD §13：未保存离开拦截，统一走 useDirtyCheck.guard） ---------- */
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
  const valid = await baseFormRef.value?.validate().catch(() => false)
  if (!valid) return
  submitting.value = true
  try {
    if (isEdit.value) {
      await RoleApi.updateRole(form as any)
      message.success('角色已更新')
    } else {
      // code 由后端按名称拼音首字母＋3位序号生成（Q-R05），前端不传
      const { code: _ignored, ...payload } = form
      await RoleApi.createRole(payload as any)
      message.success('角色已创建，可在列表继续配置菜单权限、数据权限与成员')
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
    size="500px"
    :before-close="requestClose"
    @update:modelValue="visible = $event"
  >
    <div class="form-body">
      <div class="form-intro">
        <span class="form-intro-mark">i</span>
        <p>
          保存后系统自动生成角色标识（名称拼音首字母＋3位序号，重名序号递增）并锁定；新增即启用、类型自定义，菜单权限/数据权限/成员保存后在独立入口分别配置。
        </p>
      </div>

      <TnFormSection title="基本信息" description="角色身份与启停" index="01">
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
              <TnInput
                v-model="form.name"
                :maxlength="30"
                show-word-limit
                placeholder="请输入角色名称"
                clearable
              />
            </div>
          </template>
          <template #code>
            <div class="form-field" data-token="code">
              <TnInput
                :model-value="form.code"
                disabled
                :placeholder="isEdit ? '' : '保存后系统自动生成'"
              />
            </div>
          </template>
          <template #sort>
            <div class="form-field" data-token="sort">
              <TnInputNumber v-model="form.sort" :min="0" controls-position="right" />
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
                :maxlength="500"
                show-word-limit
                placeholder="选填，不超过 500 字"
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
