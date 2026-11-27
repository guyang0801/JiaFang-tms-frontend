<script lang="ts" setup>
// 角色数据权限弹窗（PRD §6 卡片4：原生五档 + 指定部门组织树；Q-R02 裁决）
// 范围下拉为登记件 TnSelect；指定部门档勾选树为登记件 TnPermissionTree（父子联动、半选一并提交）
import { nextTick, reactive, ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnDrawer } from '@/components/TnDrawer'
import { TnPermissionTree } from '@/components/TnPermissionTree'
import { TnSelect } from '@/components/TnSelect'
import * as DeptApi from '@/api/system/dept'
import * as PermissionApi from '@/api/system/permission'
import { handleTree } from '@/utils/tree'
import { DATA_SCOPE_ALL, DATA_SCOPE_DEPT_CUSTOM, dataScopeLabelOf, dataScopeOptions } from './role-options'

defineOptions({ name: 'SystemRoleDataPermissionForm' })

const message = useMessage()
const emit = defineEmits(['success'])

const visible = ref(false)
const submitting = ref(false)
const loading = ref(false)

const formData = reactive({
  id: undefined as number | undefined,
  name: '',
  code: '',
  dataScope: DATA_SCOPE_ALL as number,
  dataScopeDeptIds: [] as number[]
})

const deptTree = ref<any[]>([])

const scopeTip: Record<number, string> = {
  1: '租户内全部数据；集团角色配合切换租户查看明细',
  2: '仅可见勾选业务组（部门）的数据',
  3: '仅本业务组（部门）数据',
  4: '本业务组及其下级业务组数据',
  5: '仅本人创建的数据'
}

/** 打开弹窗：加载组织树并回填已存范围/部门 */
const open = async (row: any) => {
  visible.value = true
  formData.id = row.id
  formData.name = row.name
  formData.code = row.code
  formData.dataScope = row.dataScope ?? DATA_SCOPE_ALL
  formData.dataScopeDeptIds = row.dataScopeDeptIds || []
  loading.value = true
  try {
    if (!deptTree.value.length) {
      deptTree.value = handleTree(await DeptApi.getSimpleDeptList())
    }
  } finally {
    loading.value = false
  }
  await nextTick()
}
defineExpose({ open })

const isCustomScope = () => formData.dataScope === DATA_SCOPE_DEPT_CUSTOM

/** 提交：指定部门档位必须勾选部门；其他档位清空部门勾选 */
const submit = async () => {
  if (isCustomScope() && !formData.dataScopeDeptIds.length) {
    message.warning('「指定部门」档位需至少勾选一个部门')
    return
  }
  submitting.value = true
  try {
    await PermissionApi.assignRoleDataScope({
      roleId: formData.id!,
      dataScope: formData.dataScope,
      dataScopeDeptIds: isCustomScope() ? formData.dataScopeDeptIds : []
    })
    message.success(`数据范围已设为「${dataScopeLabelOf(formData.dataScope)}」`)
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
    title="数据权限"
    size="500px"
    @update:modelValue="visible = $event"
  >
    <div v-loading="loading" class="data-perm">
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

      <div class="scope-field" data-token="dataScope">
        <div class="field-label">数据范围</div>
        <TnSelect v-model="formData.dataScope" :options="dataScopeOptions" placeholder="请选择数据范围" />
        <p class="scope-tip">{{ scopeTip[formData.dataScope] || '' }}</p>
      </div>

      <div v-if="isCustomScope()" class="scope-field" data-token="dataScopeDeptIds">
        <div class="field-label">指定部门</div>
        <div class="tree-wrap">
          <TnPermissionTree
            v-model="formData.dataScopeDeptIds"
            :data="deptTree"
            :show-toolbar="false"
            default-expand-all
            empty-text="暂无组织数据"
          />
        </div>
        <p class="tree-tip">部门树父子联动；勾选父级自动带子级，取消部分子级时父级呈半选态并一并提交。</p>
      </div>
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
.data-perm {
  min-height: 200px;
}

.drawer-foot {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.role-brief {
  display: flex;
  gap: 24px;
  margin-bottom: 14px;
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

.scope-field {
  margin-bottom: 14px;
}

.field-label {
  margin-bottom: 6px;
  color: var(--tn-700);
  font-size: var(--fs-body);
  font-weight: 500;
}

.scope-tip {
  margin: 6px 0 0;
  color: var(--tn-600);
  font-size: var(--fs-aux);
  line-height: 1.7;
}

.tree-wrap {
  max-height: 320px;
  padding: 8px 10px;
  overflow: auto;
  border: 1px solid var(--tn-200);
  border-radius: var(--tn-radius-md);
  background: var(--tn-050);
}

.tree-tip {
  margin: 8px 0 0;
  color: var(--tn-600);
  font-size: var(--fs-aux);
  line-height: 1.7;
}
</style>
