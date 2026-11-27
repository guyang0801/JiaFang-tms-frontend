<script lang="ts" setup>
// 字典数据新增/编辑抽屉（PRD §13.2：所属类型带入只读、标签、键值、排序 1~200、状态、颜色样式、备注）
// 预置字典 value 锁定只读（DEC-DICT-004）；颜色样式走语义色白名单（dict-options）
import { computed, reactive, ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnDialog } from '@/components/TnDialog'
import { TnDrawer } from '@/components/TnDrawer'
import { TnForm } from '@/components/TnForm'
import { TnFormSection } from '@/components/TnFormSection'
import { TnInput } from '@/components/TnInput'
import { TnInputNumber } from '@/components/TnInputNumber'
import { TnSelect } from '@/components/TnSelect'
import * as DictApi from '@/api/system/dict'
import { useDirtyCheck } from '@/hooks/web/useDirtyCheck'
import { colorTypeOptions, statusOptions } from './dict-options'

defineOptions({ name: 'SystemDictDataForm' })

const message = useMessage()
const emit = defineEmits(['success'])

const visible = ref(false)
const submitting = ref(false)
const formType = ref<'create' | 'update'>('create')

const defaultForm = () => ({
  id: undefined as number | undefined,
  dictType: '',
  label: '',
  value: '',
  sort: 0,
  status: 0,
  colorType: 'default',
  remark: ''
})

const form = reactive<any>(defaultForm())
const dirty = useDirtyCheck(() => form)

const isEdit = computed(() => formType.value === 'update')
const isPreset = ref(false)
const dialogTitle = computed(() => (isEdit.value ? '编辑字典数据' : '新增字典数据'))

// 契约 required=true：所属类型 / 字典标签 / 字典键值 / 状态；sort 约束 1~200（PRD AT-03）
const formRules = reactive({
  dictType: [{ required: true, message: '所属类型缺失，请从左侧选择字典类型', trigger: 'change' }],
  label: [{ required: true, message: '请输入字典标签', trigger: 'blur' }],
  value: [{ required: true, message: '请输入字典键值', trigger: 'blur' }],
  sort: [
    { required: true, message: '请输入排序', trigger: 'blur' },
    { type: 'number', min: 1, max: 200, message: '排序范围为 1~200', trigger: 'blur' }
  ],
  status: [{ required: true, message: '请选择状态', trigger: 'change' }]
})

const formFields = [
  { key: 'dictType', label: '所属类型', help: '由左侧选中类型带入，不可改' },
  { key: 'label', label: '字典标签', help: '界面显示文字，如「待分单」' },
  { key: 'value', label: '字典键值', help: '存进业务单据的值，同类型内唯一；预置字典锁定' },
  { key: 'sort', label: '排序', help: '1~200，数字小的排前' },
  { key: 'status', label: '状态' },
  { key: 'colorType', label: '颜色样式', help: 'DictTag 胶囊语义色，白名单六选一' },
  { key: 'remark', label: '备注', span: 2, help: '选填，说明该值用途' }
] as any[]

const formRef = ref()

/** 打开抽屉：create 新增（dictType 由左栏带出）/ update 编辑 */
const open = (type: 'create' | 'update', row?: any) => {
  formType.value = type
  Object.assign(form, defaultForm())
  if (type === 'update' && row) {
    Object.assign(form, {
      id: row.id,
      dictType: row.dictType,
      label: row.label,
      value: row.value,
      sort: row.sort ?? 1,
      status: row.status,
      colorType: row.colorType || 'default',
      remark: row.remark || ''
    })
    isPreset.value = !!row.preset
  } else if (row) {
    Object.assign(form, { dictType: row.type || row.dictType || '' })
    isPreset.value = false
  }
  dirty.snapshot()
  visible.value = true
}
defineExpose({ open })

/* ---------- 脏检查二次确认：未保存离开拦截 ---------- */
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
      await DictApi.updateDictData(form as any)
      message.success('字典数据已更新')
    } else {
      await DictApi.createDictData(form as any)
      message.success('字典数据已创建')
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
    size="640px"
    :before-close="requestClose"
    @update:modelValue="visible = $event"
  >
    <div class="form-body">
      <div class="form-intro">
        <span class="form-intro-mark">i</span>
        <p>
          保存后业务页面下拉立即可选（缓存自动刷新）；停用的值业务侧不再可选，历史单据回显不受影响。
        </p>
      </div>

      <TnFormSection title="字典数据" description="标签、键值、排序与状态" index="01">
        <TnForm
          ref="formRef"
          :model="form"
          :rules="formRules"
          :fields="formFields"
          :column-count="2"
          label-position="top"
        >
          <template #dictType>
            <div class="form-field" data-token="dictType">
              <TnInput v-model="form.dictType" disabled placeholder="由左侧选中类型带入" />
            </div>
          </template>
          <template #label>
            <div class="form-field" data-token="label">
              <TnInput v-model="form.label" :maxlength="50" show-word-limit placeholder="请输入字典标签" clearable />
            </div>
          </template>
          <template #value>
            <div class="form-field" data-token="value">
              <TnInput
                v-model="form.value"
                :maxlength="64"
                :disabled="isEdit && isPreset"
                show-word-limit
                :placeholder="isEdit && isPreset ? '预置值已锁定' : '如 split'"
                clearable
              />
            </div>
          </template>
          <template #sort>
            <div class="form-field" data-token="sort">
              <TnInputNumber v-model="form.sort" :min="1" :max="200" controls-position="right" />
            </div>
          </template>
          <template #status>
            <div class="form-field" data-token="status">
              <TnSelect v-model="form.status" :options="statusOptions" placeholder="请选择状态" />
            </div>
          </template>
          <template #colorType>
            <div class="form-field" data-token="colorType">
              <TnSelect v-model="form.colorType" :options="colorTypeOptions" placeholder="默认（中性）" clearable />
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
