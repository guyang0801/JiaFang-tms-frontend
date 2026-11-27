<script lang="ts" setup>
// 岗位新增/编辑抽屉（PRD §12：岗位名称、编码、顺序、状态、备注）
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
import * as PostApi from '@/api/system/post'
import { useDirtyCheck } from '@/hooks/web/useDirtyCheck'
import { commonStatusOptions } from '@/constants/commonStatus'

defineOptions({ name: 'SystemPostForm' })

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
  status: 0,
  remark: ''
})

const form = reactive<any>(defaultForm())
const dirty = useDirtyCheck(() => form)

const isEdit = computed(() => formType.value === 'update')
const dialogTitle = computed(() => (isEdit.value ? '编辑岗位' : '新增岗位'))

// 契约 required=true：岗位名称 / 岗位编码 / 状态
const formRules = reactive({
  name: [{ required: true, message: '请输入岗位名称', trigger: 'blur' }],
  code: [{ required: true, message: '请输入岗位编码', trigger: 'blur' }],
  status: [{ required: true, message: '请选择状态', trigger: 'change' }]
})

// 必填只由 formRules 声明（DESIGN §五：单一来源，TnForm 从 rules 派生红星）
const formFields = [
  { key: 'name', label: '岗位名称', help: '本公司内唯一，如 项目经理' },
  { key: 'code', label: '岗位编码', help: '稳定引用键，本公司内唯一' },
  { key: 'sort', label: '岗位顺序', help: '默认 0，越小越靠前' },
  { key: 'status', label: '状态' },
  { key: 'remark', label: '备注', span: 2, help: '选填，不超过 200 字' }
] as any[]

const formRef = ref()

/** 打开抽屉：create 新增 / update 编辑 */
const open = (type: 'create' | 'update', row?: any) => {
  formType.value = type
  Object.assign(form, defaultForm())
  if (type === 'update' && row) {
    Object.assign(form, {
      id: row.id,
      name: row.name,
      code: row.code,
      sort: row.sort,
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
      await PostApi.updatePost(form as any)
      message.success('岗位已更新')
    } else {
      await PostApi.createPost(form as any)
      message.success('岗位已创建')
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
        <p>岗位按租户独立维护；编码创建后仍可修改，但已被用户引用时请先解除引用。</p>
      </div>

      <TnFormSection title="岗位信息" description="名称、编码、顺序与状态" index="01">
        <TnForm
          ref="formRef"
          :model="form"
          :rules="formRules"
          :fields="formFields"
          :column-count="2"
          label-position="top"
        >
          <template #name>
            <div class="form-field" data-token="name">
              <TnInput v-model="form.name" :maxlength="50" show-word-limit placeholder="请输入岗位名称" clearable />
            </div>
          </template>
          <template #code>
            <div class="form-field" data-token="code">
              <TnInput v-model="form.code" :maxlength="64" show-word-limit placeholder="请输入岗位编码" clearable />
            </div>
          </template>
          <template #sort>
            <div class="form-field" data-token="sort">
              <TnInputNumber v-model="form.sort" :min="0" controls-position="right" />
            </div>
          </template>
          <template #status>
            <div class="form-field" data-token="status">
              <TnSelect v-model="form.status" :options="commonStatusOptions" placeholder="请选择状态" />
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
