<script lang="ts" setup>
// 菜单新增/编辑抽屉（PRD §12：三段式分组，字段按菜单类型联动显隐）
// DEC-MENU-001：沿用芋道 MenuTypeEnum（1 目录 / 2 菜单 / 3 按钮）与原生接口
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
import { TnTreeSelect } from '@/components/TnTreeSelect'
import * as MenuApi from '@/api/system/menu'
import { useDirtyCheck } from '@/hooks/web/useDirtyCheck'
import { commonStatusOptions } from '@/constants/commonStatus'
import {
  MENU_TYPE_BUTTON,
  MENU_TYPE_DIRECTORY,
  MENU_TYPE_MENU,
  alwaysShowOptions,
  keepAliveOptions,
  menuTypeOptions,
  visibleOptions
} from './menu-options'

defineOptions({ name: 'SystemMenuForm' })

const props = defineProps<{ rows?: any[] }>()
const message = useMessage()
const emit = defineEmits(['success'])

const visible = ref(false)
const submitting = ref(false)
const formType = ref<'create' | 'update'>('create')

const defaultForm = () => ({
  id: undefined as number | undefined,
  name: '',
  type: MENU_TYPE_DIRECTORY,
  parentId: 0 as number,
  path: '',
  component: '',
  componentName: '',
  permission: '',
  icon: '',
  sort: 0,
  status: 0,
  visible: true as boolean | number,
  keepAlive: false as boolean | number,
  alwaysShow: false as boolean | number
})

const form = reactive<any>(defaultForm())
const dirty = useDirtyCheck(() => form)

const isEdit = computed(() => formType.value === 'update')
const dialogTitle = computed(() => (isEdit.value ? '编辑菜单' : '新增菜单'))
const isDirectory = computed(() => Number(form.type) === MENU_TYPE_DIRECTORY)
const isMenu = computed(() => Number(form.type) === MENU_TYPE_MENU)
const isButton = computed(() => Number(form.type) === MENU_TYPE_BUTTON)

/* ---------- 上级菜单树：编辑时排除自身子树，防自挂 ---------- */
const subtreeIds = (id: number): number[] => {
  const ids = [Number(id)]
  let changed = true
  while (changed) {
    changed = false
    for (const row of props.rows || []) {
      if (ids.includes(Number(row.parentId)) && !ids.includes(Number(row.id))) {
        ids.push(Number(row.id))
        changed = true
      }
    }
  }
  return ids
}

const buildTree = (source: any[]): any[] => {
  const map = new Map<number, any>()
  source.forEach((row) => map.set(Number(row.id), { ...row, children: [] }))
  const roots: any[] = []
  map.forEach((node) => {
    const parent = map.get(Number(node.parentId))
    if (parent) parent.children.push(node)
    else roots.push(node)
  })
  return roots
}

const parentTree = computed(() => {
  const excluded = new Set(isEdit.value && form.id ? subtreeIds(form.id) : [])
  const source = (props.rows || []).filter((row: any) => !excluded.has(Number(row.id)))
  const tree = buildTree(source)
  return [{ id: 0, name: '根目录', children: tree }]
})

// 契约 required=true：名称 / 类型 / 上级 / 排序 / 路由地址；权限标识按钮类型必填（校验器联动）
const formRules = reactive({
  name: [{ required: true, message: '请输入菜单名称', trigger: 'blur' }],
  type: [{ required: true, message: '请选择菜单类型', trigger: 'change' }],
  parentId: [{ required: true, message: '请选择上级菜单', trigger: 'change' }],
  sort: [{ required: true, message: '请输入显示排序', trigger: 'blur' }],
  path: [
    {
      required: true,
      validator: (_rule: any, value: any, callback: (err?: Error) => void) => {
        if (!isButton.value && !String(value || '').trim()) callback(new Error('目录/菜单类型必须填写路由地址'))
        else callback()
      },
      trigger: 'blur'
    }
  ],
  permission: [
    {
      validator: (_rule: any, value: any, callback: (err?: Error) => void) => {
        if (isButton.value && !String(value || '').trim()) callback(new Error('按钮类型必须填写权限标识'))
        else callback()
      },
      trigger: 'blur'
    }
  ],
  status: [{ required: true, message: '请选择状态', trigger: 'change' }]
})

// 必填只由 formRules 声明（DESIGN §五：单一来源，TnForm 从 rules 派生红星）
const formFields = computed((): any[] => [
  { key: 'name', label: '菜单名称', help: '导航与树上显示的名字' },
  { key: 'type', label: '菜单类型', help: '目录只挂层级，菜单挂路由页面，按钮挂权限串' },
  { key: 'parentId', label: '上级菜单', help: '决定挂载层级' },
  { key: 'sort', label: '显示排序', help: '同级节点越小越靠前' },
  ...(isButton.value
    ? []
    : [{ key: 'path', label: '路由地址', help: '前端路由路径，如 /system/menu' }]),
  ...(isMenu.value
    ? [
        { key: 'component', label: '组件路径', help: '对应 .vue 视图路径，如 system/menu/index' },
        { key: 'componentName', label: '组件名称', help: '开启缓存时用于 keepAlive 匹配' }
      ]
    : []),
  { key: 'permission', label: '权限标识', help: 'RBAC 权限串，如 system:menu:create；按钮类型必填' },
  ...(isButton.value ? [] : [{ key: 'icon', label: '显示图标', help: '导航图标名，如 ep:plus；留空无图标' }]),
  { key: 'status', label: '状态' },
  ...(isMenu.value
    ? [
        { key: 'visible', label: '是否可见', help: '路由仍生效但导航栏隐藏' },
        { key: 'keepAlive', label: '是否缓存', help: '页签切换时保留页面状态' }
      ]
    : []),
  ...(isDirectory.value ? [{ key: 'alwaysShow', label: '总是显示', help: '只有一个子节点时也显示父层级' }] : [])
])

const formRef = ref()

/** 打开抽屉：create 新增 / update 编辑；create 可带默认上级 */
const open = (type: 'create' | 'update', row?: any, parentId?: number) => {
  formType.value = type
  Object.assign(form, defaultForm())
  if (parentId != null) form.parentId = Number(parentId)
  if (type === 'update' && row) {
    Object.assign(form, {
      id: row.id,
      name: row.name,
      type: Number(row.type),
      parentId: Number(row.parentId),
      path: row.path || '',
      component: row.component || '',
      componentName: row.componentName || '',
      permission: row.permission || '',
      icon: row.icon || '',
      sort: Number(row.sort || 0),
      status: Number(row.status),
      visible: row.visible === false ? 0 : 1,
      keepAlive: row.keepAlive === true ? 1 : 0,
      alwaysShow: row.alwaysShow === true ? 1 : 0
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
    const payload = {
      ...form,
      visible: form.visible === 1 || form.visible === true,
      keepAlive: form.keepAlive === 1 || form.keepAlive === true,
      alwaysShow: form.alwaysShow === 1 || form.alwaysShow === true
    }
    if (isEdit.value) {
      await MenuApi.updateMenu(payload as any)
      message.success('菜单已更新')
    } else {
      await MenuApi.createMenu(payload as any)
      message.success('菜单已创建')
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
        <p>菜单是 RBAC 骨架：目录/菜单挂导航与路由，按钮挂权限串；字段随菜单类型联动显隐。</p>
      </div>

      <TnFormSection title="基本信息" description="名称、类型、上级与排序" index="01">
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
              <TnInput v-model="form.name" :maxlength="50" show-word-limit placeholder="请输入菜单名称" clearable />
            </div>
          </template>
          <template #type>
            <div class="form-field" data-token="type">
              <TnSelect v-model="form.type" :options="menuTypeOptions" placeholder="请选择菜单类型" />
            </div>
          </template>
          <template #parentId>
            <div class="form-field" data-token="parentId">
              <TnTreeSelect
                v-model="form.parentId"
                :data="parentTree"
                :props="{ label: 'name', children: 'children' }"
                node-key="id"
                check-strictly
                filterable
                placeholder="请选择上级菜单"
              />
            </div>
          </template>
          <template #sort>
            <div class="form-field" data-token="sort">
              <TnInputNumber v-model="form.sort" :min="0" controls-position="right" />
            </div>
          </template>
        </TnForm>
      </TnFormSection>

      <TnFormSection
        v-if="!isButton"
        title="路由与组件"
        :description="isMenu ? '路由、视图组件与页签行为' : '目录只需路由地址'"
        index="02"
      >
        <TnForm
          :model="form"
          :rules="formRules"
          :fields="formFields"
          :column-count="2"
          label-position="top"
        >
          <template #path>
            <div class="form-field" data-token="path">
              <TnInput v-model="form.path" :maxlength="200" placeholder="请输入路由地址，如 /system/menu" clearable />
            </div>
          </template>
          <template #icon>
            <div class="form-field" data-token="icon">
              <TnInput v-model="form.icon" :maxlength="100" placeholder="图标名，如 ep:menu；留空无图标" clearable />
            </div>
          </template>
          <template v-if="isMenu" #component>
            <div class="form-field" data-token="component">
              <TnInput v-model="form.component" :maxlength="200" placeholder="如 system/menu/index" clearable />
            </div>
          </template>
          <template v-if="isMenu" #componentName>
            <div class="form-field" data-token="componentName">
              <TnInput v-model="form.componentName" :maxlength="100" placeholder="如 SystemMenu" clearable />
            </div>
          </template>
          <template v-if="isMenu" #visible>
            <div class="form-field" data-token="visible">
              <TnSelect v-model="form.visible" :options="visibleOptions" placeholder="请选择" />
            </div>
          </template>
          <template v-if="isMenu" #keepAlive>
            <div class="form-field" data-token="keepAlive">
              <TnSelect v-model="form.keepAlive" :options="keepAliveOptions" placeholder="请选择" />
            </div>
          </template>
          <template v-if="isDirectory" #alwaysShow>
            <div class="form-field" data-token="alwaysShow">
              <TnSelect v-model="form.alwaysShow" :options="alwaysShowOptions" placeholder="请选择" />
            </div>
          </template>
        </TnForm>
      </TnFormSection>

      <TnFormSection title="权限与展示" description="权限串、图标与状态" index="03">
        <TnForm
          :model="form"
          :rules="formRules"
          :fields="formFields"
          :column-count="2"
          label-position="top"
        >
          <template #permission>
            <div class="form-field" data-token="permission">
              <TnInput v-model="form.permission" :maxlength="100" placeholder="如 system:menu:create" clearable />
            </div>
          </template>
          <template #status>
            <div class="form-field" data-token="status">
              <TnSelect v-model="form.status" :options="commonStatusOptions" placeholder="请选择状态" />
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
