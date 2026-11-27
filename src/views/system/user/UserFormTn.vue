<script lang="ts" setup>
// 用户新增/编辑抽屉（PRD §4/§5：右侧抽屉、两组「基本信息 / 归属与授权」）
// 必填校验由 index.vue 的 formRules 传入，TnForm fields 必须带 prop 注册，否则 validate() 空转
import { computed, reactive, ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnDatePicker } from '@/components/TnDatePicker'
import { TnDialog } from '@/components/TnDialog'
import { TnDrawer } from '@/components/TnDrawer'
import { TnForm } from '@/components/TnForm'
import { TnFormSection } from '@/components/TnFormSection'
import { TnInput } from '@/components/TnInput'
import { TnSelect } from '@/components/TnSelect'
import * as UserApi from '@/api/system/user'
import * as PermissionApi from '@/api/system/permission'
import { useDirtyCheck } from '@/hooks/web/useDirtyCheck'

defineOptions({ name: 'SystemUserFormTn' })

const props = withDefaults(
  defineProps<{
    rules?: Record<string, any[]>
    deptOptions?: { label: string; value: number }[]
    postOptions?: { label: string; value: number }[]
    roleOptions?: { label: string; value: number }[]
  }>(),
  { rules: () => ({}), deptOptions: () => [], postOptions: () => [], roleOptions: () => [] }
)

const message = useMessage()
const emit = defineEmits(['success'])

const visible = ref(false)
const submitting = ref(false)
const formType = ref<'create' | 'update'>('create')

// 组织/岗位/角色选项由页面注入（S5 接真实精简接口），本菜单不跨菜单引用组织管理组件
const deptOptionList = computed(() => props.deptOptions || [])
const postOptionList = computed(() => props.postOptions || [])
const roleOptionList = computed(() => props.roleOptions || [])
const statusOptions = [
  { label: '启用', value: 0 },
  { label: '停用', value: 1 }
]

const defaultForm = () => ({
  id: undefined as number | undefined,
  username: '',
  nickname: '',
  mobile: '',
  email: '',
  deptId: undefined as number | undefined,
  postIds: [] as string[],
  roleIds: [] as number[],
  status: 0,
  expireTime: '2099-12-31'
})

const form = reactive<any>(defaultForm())
const dirty = useDirtyCheck(() => form, { ignore: ['id'] })

const isEdit = computed(() => formType.value === 'update')
const dialogTitle = computed(() => (isEdit.value ? '编辑账号' : '新增账号'))

const baseFields = [
  { key: 'username', label: '账号' },
  { key: 'nickname', label: '姓名' },
  { key: 'mobile', label: '手机号' },
  { key: 'email', label: '邮箱' }
]

const authFields = [
  { key: 'deptId', label: '所属组织', slot: 'dept_id' },
  { key: 'postIds', label: '岗位', slot: 'post_ids' },
  { key: 'roleIds', label: '角色', slot: 'role_ids' },
  { key: 'status', label: '状态' },
  { key: 'expireTime', label: '到期日', slot: 'expire_time' }
]

const baseFormRef = ref()
const authFormRef = ref()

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
      email: row.email || '',
      deptId: row.dept_id,
      postIds: [...(row.post_ids || [])],
      roleIds: [...(row.role_ids || [])],
      status: row.status,
      expireTime: row.expire_time || '2099-12-31'
    })
  }
  dirty.snapshot()
  visible.value = true
}
defineExpose({ open })

/* ---------- 脏检查二次确认（PRD §8：未保存离开拦截，统一走 TnDialog） ---------- */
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

/* ---------- 提交：保存后调用原生 assign-user-role 挂角色（T-USR-06） ---------- */
const submit = async () => {
  const results = await Promise.all([
    baseFormRef.value?.validate().catch(() => false),
    authFormRef.value?.validate().catch(() => false)
  ])
  if (!results.every(Boolean)) return
  submitting.value = true
  try {
    const payload = {
      username: form.username,
      nickname: form.nickname,
      mobile: form.mobile,
      email: form.email,
      deptId: form.deptId,
      postIds: form.postIds,
      status: form.status,
      expireTime: form.expireTime
    }
    if (isEdit.value) {
      await UserApi.updateUser({ ...payload, id: form.id } as any)
      if (form.roleIds.length) {
        await PermissionApi.assignUserRole({ userId: form.id as number, roleIds: form.roleIds.map(Number) })
      }
      message.success(form.roleIds.length ? '用户已更新，角色已挂接' : '用户已更新，该账号暂无功能权限')
    } else {
      const created: any = await UserApi.createUser(payload as any)
      const userId = created?.id ?? created
      if (userId && form.roleIds.length) {
        await PermissionApi.assignUserRole({ userId: Number(userId), roleIds: form.roleIds.map(Number) })
      }
      message.success(
        userId && form.roleIds.length
          ? '用户已创建，角色已挂接；初始密码沿用全局配置'
          : '用户已创建，该账号暂无功能权限；初始密码沿用全局配置'
      )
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
        <p>账号在租户内唯一、建后不可改；初始密码沿用全局配置，用户首次登录后自行改密。</p>
      </div>

      <TnFormSection title="基本信息" description="登录账号与身份联系方式" index="01">
        <TnForm
          ref="baseFormRef"
          :model="form"
          :rules="props.rules"
          :fields="baseFields"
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
                placeholder="租户内唯一，建后不可改"
                clearable
              />
            </div>
          </template>
          <template #nickname>
            <div class="form-field" data-token="nickname">
              <TnInput v-model="form.nickname" :maxlength="20" show-word-limit placeholder="请输入姓名" clearable />
            </div>
          </template>
          <template #mobile>
            <div class="form-field" data-token="mobile">
              <TnInput v-model="form.mobile" :maxlength="11" placeholder="11 位手机号" clearable />
            </div>
          </template>
          <template #email>
            <div class="form-field" data-token="email">
              <TnInput v-model="form.email" placeholder="选填" clearable />
            </div>
          </template>
        </TnForm>
      </TnFormSection>

      <TnFormSection title="归属与授权" description="组织、岗位、角色与有效期" index="02">
        <TnForm
          ref="authFormRef"
          :model="form"
          :rules="props.rules"
          :fields="authFields"
          :column-count="2"
          label-position="top"
        >
          <template #dept_id>
            <div class="form-field" data-token="dept_id">
              <TnSelect v-model="form.deptId" :options="deptOptionList" placeholder="请选择所属组织" clearable />
            </div>
          </template>
          <template #post_ids>
            <div class="form-field" data-token="post_ids">
              <TnSelect v-model="form.postIds" :options="postOptionList" multiple placeholder="请选择岗位" clearable />
            </div>
          </template>
          <template #role_ids>
            <div class="form-field" data-token="role_ids" data-gate="userAssignRole">
              <TnSelect v-model="form.roleIds" :options="roleOptionList" multiple placeholder="可留空，保存后生效" clearable />
            </div>
          </template>
          <template #status>
            <div class="form-field" data-token="status">
              <TnSelect v-model="form.status" :options="statusOptions" placeholder="请选择状态" />
            </div>
          </template>
          <template #expire_time>
            <div class="form-field" data-token="expire_time">
              <TnDatePicker v-model="form.expireTime" type="date" value-format="YYYY-MM-DD" />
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
