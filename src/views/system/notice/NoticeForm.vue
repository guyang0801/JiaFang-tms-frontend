<script lang="ts" setup>
// 公告新增/编辑抽屉 · 就地 Tn 化（口径：产品需求-消息中心 V1.2 DEC-MSG-005；字段沿原生 NoticeDO）
// 原生 content 为富文本编辑器（wangEditor，未封装 Tn 件）；原型态以多行文本编辑，字段口径不变
// 必填校验唯一来源是 formRules；字段必须带 prop 注册，否则 validate() 空转（登录页 S6 事故口径）
import { computed, reactive, ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnDialog } from '@/components/TnDialog'
import { TnDrawer } from '@/components/TnDrawer'
import { TnForm } from '@/components/TnForm'
import { TnFormSection } from '@/components/TnFormSection'
import { TnInput } from '@/components/TnInput'
import { TnSelect } from '@/components/TnSelect'
import * as NoticeApi from '@/api/system/notice'
import { useDirtyCheck } from '@/hooks/web/useDirtyCheck'
import { commonStatusOptions } from '@/constants/commonStatus'

defineOptions({ name: 'SystemNoticeForm' })

const message = useMessage()
const emit = defineEmits(['success'])

const visible = ref(false)
const submitting = ref(false)
const formType = ref<'create' | 'update'>('create')

const noticeTypeOptions = [
  { label: '通知', value: 1 },
  { label: '公告', value: 2 }
]

const defaultForm = () => ({
  id: undefined as number | undefined,
  title: '',
  type: undefined as number | undefined,
  content: '',
  status: 0,
  remark: ''
})

const form = reactive<any>(defaultForm())
const dirty = useDirtyCheck(() => form)

const isEdit = computed(() => formType.value === 'update')
const dialogTitle = computed(() => (isEdit.value ? '编辑公告' : '新增公告'))

// 契约 required=true：公告标题 / 公告类型 / 公告内容 / 状态
const formRules = reactive({
  title: [{ required: true, message: '请输入公告标题', trigger: 'blur' }],
  type: [{ required: true, message: '请选择公告类型', trigger: 'change' }],
  content: [{ required: true, message: '请输入公告内容', trigger: 'blur' }],
  status: [{ required: true, message: '请选择状态', trigger: 'change' }]
})

const formFields = [
  { key: 'title', label: '公告标题', help: '列表里的识别名，如 系统升级维护通知' },
  { key: 'type', label: '公告类型' },
  { key: 'status', label: '状态' },
  { key: 'content', label: '公告内容', span: 2, help: '推送时作为站内信正文发送给用户' },
  { key: 'remark', label: '备注', span: 2, help: '选填，说明公告背景' }
] as any[]

const formRef = ref()

/** 打开抽屉：create 新增 / update 编辑（编辑时按原生口径拉详情回填） */
const open = async (type: 'create' | 'update', id?: number) => {
  formType.value = type
  Object.assign(form, defaultForm())
  dirty.snapshot()
  visible.value = true
  if (type === 'update' && id) {
    const data: any = await NoticeApi.getNotice(id)
    Object.assign(form, {
      id: data.id,
      title: data.title,
      type: data.type,
      content: data.content,
      status: data.status,
      remark: data.remark || ''
    })
    dirty.snapshot()
  }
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
      await NoticeApi.updateNotice(form as any)
      message.success('公告已更新')
    } else {
      await NoticeApi.createNotice(form as any)
      message.success('公告已创建')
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
        <p>公告保存后可在列表行执行「推送」，推送会把公告内容作为站内信发送给用户；标题与内容为必填。</p>
      </div>

      <TnFormSection title="公告信息" description="标题、类型与状态" index="01">
        <TnForm
          ref="formRef"
          :model="form"
          :rules="formRules"
          :fields="formFields"
          :column-count="2"
          label-position="top"
        >
          <template #title>
            <div class="form-field" data-token="title">
              <TnInput v-model="form.title" :maxlength="64" show-word-limit placeholder="请输入公告标题" clearable />
            </div>
          </template>
          <template #type>
            <div class="form-field" data-token="type">
              <TnSelect v-model="form.type" :options="noticeTypeOptions" placeholder="请选择公告类型" />
            </div>
          </template>
          <template #status>
            <div class="form-field" data-token="status">
              <TnSelect v-model="form.status" :options="commonStatusOptions" placeholder="请选择状态" />
            </div>
          </template>
          <template #content>
            <div class="form-field" data-token="content">
              <TnInput
                v-model="form.content"
                type="textarea"
                :rows="6"
                placeholder="请输入公告内容，推送时作为站内信正文"
              />
            </div>
          </template>
          <template #remark>
            <div class="form-field" data-token="remark">
              <TnInput
                v-model="form.remark"
                type="textarea"
                :rows="2"
                :maxlength="255"
                show-word-limit
                placeholder="选填，不超过 255 字"
              />
            </div>
          </template>
        </TnForm>
      </TnFormSection>

      <TnFormSection title="推送说明" description="公告内容的下发通道与确认动作" index="02">
        <div class="push-hint">
          <p>推送 = 把本条公告内容作为站内信发送给用户，接收人可在「我的站内信」查看。</p>
          <p>推送入口在列表行「推送」按钮，弹窗确认后立即生效；公告状态停用不影响推送（沿原生口径）。</p>
        </div>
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

.push-hint {
  padding: 9px 12px;
  border: 1px solid var(--tn-200);
  border-radius: var(--tn-radius-md);
  background: var(--tn-050);
  color: var(--tn-600);
  font-size: var(--fs-aux);
  line-height: 1.8;

  p {
    margin: 0;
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
