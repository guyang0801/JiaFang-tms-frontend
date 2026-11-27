<script lang="ts" setup>
// 组织新增/编辑抽屉（PRD §6 卡片 2 / §11）：两组「基本信息 / 层级与排序」
// 必填校验走 TnForm fields 模式：字段必须带 prop 注册，否则 validate() 空转（S6 门禁口径）
import { computed, reactive, ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnDialog } from '@/components/TnDialog'
import { TnDrawer } from '@/components/TnDrawer'
import { TnForm } from '@/components/TnForm'
import { TnFormSection } from '@/components/TnFormSection'
import { TnInput } from '@/components/TnInput'
import { TnInputNumber } from '@/components/TnInputNumber'
import { TnSelect } from '@/components/TnSelect'
import { TnTreeSelect } from '@/components/TnTreeSelect'
import * as OrganizationApi from '@/api/system/organization'
import { useDirtyCheck } from '@/hooks/web/useDirtyCheck'
import { depthLabelOf, MAX_ORG_DEPTH, statusOptions } from './organization-options'

defineOptions({ name: 'SystemOrganizationForm' })

const props = defineProps<{ nodes: any[] }>()
const message = useMessage()
const emit = defineEmits(['success'])

const visible = ref(false)
const submitting = ref(false)
const formType = ref<'create' | 'update'>('create')

const defaultForm = () => ({
  id: undefined as number | undefined,
  parentId: 0,
  name: '',
  code: '',
  sort: 1,
  depth: 1,
  status: 1,
  leader: '',
  remark: ''
})

const form = reactive<any>(defaultForm())
const dirty = useDirtyCheck(() => form)

const isEdit = computed(() => formType.value === 'update')
const dialogTitle = computed(() => (isEdit.value ? '编辑组织' : '新增组织'))
const depthText = computed(() => depthLabelOf(form.depth))

// rules 是必填判据的唯一来源（V2.1：无自定义层级名称字段）
const formRules = reactive({
  name: [{ required: true, message: '请输入组织名称', trigger: 'blur' }]
})

// 单信息块（V2.1 重组）：上级组织放第一个字段，负责人不再独占两列
const formFields = [
  { key: 'parentId', label: '上级组织', help: '默认为左侧选中的组织；所有组织均在根组织之下' },
  { key: 'name', label: '组织名称', help: '同级唯一' },
  { key: 'code', label: '组织编码', help: '当前租户内唯一，供外部引用' },
  { key: 'leader', label: '负责人' },
  { key: 'status', label: '状态' },
  { key: 'sort', label: '排序' },
  { key: 'remark', label: '备注', span: 2, help: '选填，不超过 200 字' }
]

const formRef = ref()

const subtreeIds = (id: any): number[] => {
  const ids = [Number(id)]
  let changed = true
  while (changed) {
    changed = false
    for (const row of props.nodes || []) {
      if (ids.includes(Number(row.parentId)) && !ids.includes(Number(row.id))) {
        ids.push(Number(row.id))
        changed = true
      }
    }
  }
  return ids
}

const parentTree = computed(() => {
  const excluded = new Set(isEdit.value && form.id ? subtreeIds(form.id) : [])
  const source = (props.nodes || []).filter((row) => !excluded.has(Number(row.id)))
  const map = new Map<number, any>()
  source.forEach((row) => map.set(Number(row.id), { ...row, children: [] }))
  const roots: any[] = []
  map.forEach((node) => {
    const parent = map.get(Number(node.parentId))
    if (parent) parent.children.push(node)
    else roots.push(node)
  })
  // V2.1：树顶为系统预置的 0 级根组织（真实节点），所有组织均在根下衍生，不再提供虚拟「根节点」选项
  return roots
})

const parentDepth = computed(() => {
  const parent = (props.nodes || []).find((row) => Number(row.id) === Number(form.parentId))
  return parent ? Number(parent.depth || 0) : 0
})

const nextDepth = computed(() => Math.min(MAX_ORG_DEPTH, parentDepth.value + 1))

// S5（真实口径）：根组织为每租户预置节点（名称=租户名），从节点列表推导
const rootOrgName = computed(
  () => (props.nodes || []).find((row) => Number(row.parentId) === 0)?.name || '根组织'
)

const open = (type: 'create' | 'update', row?: any, parentId: number = 0) => {
  formType.value = type
  Object.assign(form, defaultForm())
  if (type === 'update' && row) {
    Object.assign(form, {
      id: row.id,
      parentId: row.parentId,
      name: row.name,
      code: row.code,
      sort: row.sort,
      depth: row.depth,
      status: row.status,
      leader: row.leader,
      remark: row.remark || ''
    })
  } else {
    form.parentId = parentId
  }
  dirty.snapshot()
  visible.value = true
}
defineExpose({ open })

/* ---------- 脏检查二次确认 ---------- */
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
  const valid = await formRef.value?.validate().catch(() => false)
  if (!valid) return
  const parentId = Number(form.parentId || 0)
  if (!parentId || !(props.nodes || []).some((row) => Number(row.id) === parentId)) {
    message.warning('请选择上级组织')
    return
  }
  if (parentDepth.value + 1 > MAX_ORG_DEPTH) {
    message.warning(`最多支持 ${MAX_ORG_DEPTH} 级组织架构`)
    return
  }
  const duplicated = (props.nodes || []).some(
    (row) =>
      Number(row.id) !== Number(form.id) &&
      Number(row.parentId) === parentId &&
      String(row.name).trim() === String(form.name).trim()
  )
  if (duplicated) {
    message.warning('同级组织名称不可重复')
    return
  }
  submitting.value = true
  try {
    const payload = { ...form, parentId, depth: parentDepth.value + 1 }
    if (isEdit.value) {
      await OrganizationApi.updateOrganization(payload as any)
      message.success('组织已更新')
    } else {
      await OrganizationApi.createOrganization(payload as any)
      message.success('组织已创建')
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
        <p>
          当前为
          <b data-token="depth">{{ isEdit ? depthText : `第 ${nextDepth} 级` }}</b>
          。所有组织均在系统预置的 0 级根组织（{{ rootOrgName }}）之下衍生，根下最多支持 {{ MAX_ORG_DEPTH }} 级；租户归属由登录态注入，本页不可改。
        </p>
      </div>

      <TnFormSection title="组织信息" description="上级组织默认为左侧选中的节点；所有组织均在根组织之下" index="01">
        <TnForm
          ref="formRef"
          :model="form"
          :rules="formRules"
          :fields="formFields"
          :column-count="2"
          label-position="top"
        >
          <template #parentId>
            <div class="form-field" data-token="parentId">
              <TnTreeSelect
                v-model="form.parentId"
                :data="parentTree"
                :props="{ label: 'name', children: 'children' }"
                node-key="id"
                check-strictly
                filterable
                placeholder="默认为当前选中的组织"
              />
            </div>
          </template>
          <template #name>
            <div class="form-field" data-token="name">
              <TnInput v-model="form.name" :maxlength="40" show-word-limit clearable placeholder="请输入组织名称" />
            </div>
          </template>
          <template #code>
            <div class="form-field" data-token="code">
              <TnInput v-model="form.code" :maxlength="32" show-word-limit clearable placeholder="选填，租户内唯一" />
            </div>
          </template>
          <template #leader>
            <div class="form-field" data-token="leader">
              <TnInput v-model="form.leader" :maxlength="20" clearable placeholder="请输入负责人" />
            </div>
          </template>
          <template #status>
            <div class="form-field" data-token="status">
              <TnSelect v-model="form.status" :options="statusOptions" placeholder="请选择状态" />
            </div>
          </template>
          <template #sort>
            <div class="form-field" data-token="sort">
              <TnInputNumber v-model="form.sort" :min="0" controls-position="right" />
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

  b {
    color: var(--tn-primary);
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
