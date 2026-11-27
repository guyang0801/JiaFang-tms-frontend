<script lang="ts" setup>
// 角色菜单权限弹窗（PRD §6 卡片3：三级树，按钮为树节点；V1.3 裁决）
// 树本体为登记件 TnPermissionTree：勾父带子孙、半选父级随 v-model 一并提交（对齐 assignRoleMenu 口径）
// 工具行（全选/全不选/展开全部/收起全部）由 TnPermissionTree 内部渲染
import { reactive, ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnDrawer } from '@/components/TnDrawer'
import { TnPermissionTree } from '@/components/TnPermissionTree'
import * as MenuApi from '@/api/system/menu'
import * as PermissionApi from '@/api/system/permission'
import { handleTree } from '@/utils/tree'
import { visibleMenusOf } from './role-options'

defineOptions({ name: 'SystemRoleAssignMenuForm' })

const message = useMessage()
const emit = defineEmits(['success'])

const visible = ref(false)
const submitting = ref(false)
const treeLoading = ref(false)

const formData = reactive({
  id: undefined as number | undefined,
  name: '',
  code: '',
  menuIds: [] as number[]
})

const menuTree = ref<any[]>([])

/** 打开弹窗：先加载菜单树再回填已存权限（含半选父级），树自动计算勾选/半选态 */
const open = async (row: any) => {
  visible.value = true
  formData.id = row.id
  formData.name = row.name
  formData.code = row.code
  formData.menuIds = []
  treeLoading.value = true
  try {
    menuTree.value = handleTree(visibleMenusOf(await MenuApi.getSimpleMenusList()))
    formData.menuIds = await PermissionApi.getRoleMenuList(row.id)
  } finally {
    treeLoading.value = false
  }
}
defineExpose({ open })

/** 提交：TnPermissionTree 的 v-model 已含全选 key + 半选父级 key，直接提交 */
const submit = async () => {
  if (!formData.menuIds.length) {
    message.warning('一个都不勾选时，该角色账号登录后看不到任何业务菜单，请确认')
  }
  submitting.value = true
  try {
    await PermissionApi.assignRoleMenu({
      roleId: formData.id!,
      menuIds: formData.menuIds
    })
    message.success('菜单权限已保存')
    visible.value = false
    emit('success')
  } catch {
    // 请求层已统一提示
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <TnDrawer
    :model-value="visible"
    title="功能权限"
    size="500px"
    @update:modelValue="visible = $event"
  >
    <div v-loading="treeLoading" class="assign-menu">
      <div class="role-brief">
        <div class="brief-item">
          <span class="brief-label">角色名称</span>
          <span class="brief-value">{{ formData.name || '-' }}</span>
        </div>
        <div class="brief-item">
          <span class="brief-label">角色标识</span>
          <span class="brief-value">{{ formData.code || '-' }}</span>
        </div>
      </div>

      <div class="tree-wrap" data-token="menuIds">
        <TnPermissionTree v-model="formData.menuIds" :data="menuTree" />
      </div>
      <p class="tree-tip">勾父自动带子孙；按钮挂在对应菜单下作为独立树节点；取消子节点致父部分勾选时父呈半选态并一并提交。</p>
    </div>

    <template #footer>
      <div class="drawer-foot">
        <TnButton @click="visible = false">取 消</TnButton>
        <TnButton variant="primary" :loading="submitting" @click="submit">
          {{ submitting ? '保存中…' : '确 定' }}
        </TnButton>
      </div>
    </template>
  </TnDrawer>
</template>

<style scoped lang="scss">
.assign-menu {
  min-height: 320px;
}

.drawer-foot {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.role-brief {
  display: flex;
  gap: 24px;
  margin-bottom: 12px;
}

.brief-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.brief-label {
  color: var(--tn-600);
  font-size: var(--fs-aux);
}

.brief-value {
  color: var(--tn-800);
  font-size: var(--fs-body);
  font-weight: 500;
}

.tree-wrap {
  max-height: 420px;
  padding: 8px 10px;
  overflow: auto;
  border: 1px solid var(--tn-200);
  border-radius: var(--tn-radius-md);
  background: var(--tn-050);
}

.tree-tip {
  margin: 10px 0 0;
  color: var(--tn-600);
  font-size: var(--fs-aux);
  line-height: 1.7;
}
</style>
