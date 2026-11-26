<script lang="ts" setup>
import { reactive, ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnDialog } from '@/components/TnDialog'
import { TnPagination } from '@/components/TnPagination'
import { TnStatusTag } from '@/components/TnStatusTag'
import { TnTable } from '@/components/TnTable'
import { TnTableToolbar } from '@/components/TnTableToolbar'
import type { TnToolbarAction } from '@/components/TnTableToolbar'

defineOptions({ name: 'TnTableToolbarExample' })

const message = useMessage()

const columns = [
  { type: 'selection', prop: 'selection' },
  { type: 'index', label: '序号' },
  { prop: 'name', label: '客户全称', minWidth: 160 },
  { prop: 'code', label: '客户编码', width: 130 },
  { prop: 'status', label: '状态', width: 100, slot: 'status' }
]

const rows = ref([
  { id: 1, name: '华东物流有限公司', code: 'KH-0001', status: '有效', tone: 'success' },
  { id: 2, name: '华南供应链有限公司', code: 'KH-0002', status: '待审核', tone: 'warning' },
  { id: 3, name: '西北仓储有限公司', code: 'KH-0003', status: '停用', tone: 'neutral' }
])

const checked = ref<any[]>([])
const checkedIds = ref<number[]>([])
const page = ref(1)
const pageSize = ref(10)

const onSelectionChange = (list: any[]) => {
  checked.value = list
  checkedIds.value = list.map((r) => r.id)
}

// 批量动作只声明语义，标题/文案由页面给；危险动作 variant='danger'
const actions: TnToolbarAction[] = [
  { key: 'enable', label: '批量启用' },
  { key: 'disable', label: '批量停用' },
  { key: 'delete', label: '批量删除', variant: 'danger' }
]

const confirmState = reactive({
  visible: false,
  title: '',
  content: '',
  run: () => {}
})

const ask = (title: string, content: string, run: () => void) => {
  confirmState.title = title
  confirmState.content = content
  confirmState.run = run
  confirmState.visible = true
}

const onAction = (key: string) => {
  const count = checkedIds.value.length
  if (!count) return
  if (key === 'delete') {
    ask('批量删除客户', `将删除选中的 ${count} 个客户，删除后不可恢复，是否继续？`, () => {
      rows.value = rows.value.filter((r) => !checkedIds.value.includes(r.id))
      checkedIds.value = []
      message.success('已删除')
    })
    return
  }
  message.success(`已提交：${key}（${count} 条）`)
}

const onConfirm = () => {
  confirmState.run()
  confirmState.visible = false
}
</script>

<template>
  <div class="tn-example">
    <div class="ex-section">
      <h3>TnTableToolbar（批量操作条：选中计数 + 批量动作 + 工具入口）</h3>
      <TnTableToolbar
        :selected-count="checkedIds.length"
        :total="rows.length"
        :actions="actions"
        show-import
        show-export
        @action="onAction"
        @clear="checkedIds = []"
        @refresh="message.info('刷新列表')"
        @import="message.info('打开导入抽屉')"
        @export="message.info('提交导出任务')"
        @columns="message.info('打开列设置')"
      />
      <TnTable
        :columns="columns"
        :data="rows"
        :row-key="'id'"
        style="margin-top: 8px"
        @selection-change="onSelectionChange"
      >
        <template #status="{ row }">
          <TnStatusTag :tone="row.tone" :text="row.status" />
        </template>
      </TnTable>
      <TnPagination
        v-model:page="page"
        v-model:page-size="pageSize"
        :total="rows.length"
        style="margin-top: 12px"
      />

      <TnDialog v-model="confirmState.visible" :title="confirmState.title" width="420px">
        <p class="ex-text">{{ confirmState.content }}</p>
        <template #footer>
          <div class="ex-foot">
            <TnButton @click="confirmState.visible = false">取消</TnButton>
            <TnButton variant="primary" @click="onConfirm">确定</TnButton>
          </div>
        </template>
      </TnDialog>
    </div>
  </div>
</template>

<style scoped lang="scss">
.tn-example {
  padding: 16px;
  font-family: var(--tn-font);
}
.ex-section h3 {
  margin: 0 0 10px;
  color: var(--tn-900);
  font-size: 14px;
}
.ex-text {
  margin: 0;
  color: var(--tn-800);
  font-size: var(--fs-body);
  line-height: 1.7;
}
.ex-foot {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}
</style>
