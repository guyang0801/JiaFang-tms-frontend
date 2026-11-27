<script lang="ts" setup>
import { TnButton } from '@/components/TnButton'
import { TnStatusTag } from '@/components/TnStatusTag'
import { TnHelpTip } from '@/components/TnHelpTip'
import { TnTable } from '@/components/TnTable'
import { TnSelect } from '@/components/TnSelect'
import { TnDatePicker } from '@/components/TnDatePicker'
import { TnPagination } from '@/components/TnPagination'
import { TnForm } from '@/components/TnForm'
import { TnInput } from '@/components/TnInput'
import { TnSearch } from '@/components/TnSearch'
import { TnDrawer } from '@/components/TnDrawer'
import { TnCheckbox } from '@/components/TnCheckbox'
import { TnInputNumber } from '@/components/TnInputNumber'
import { TnTreeSelect } from '@/components/TnTreeSelect'
import { TnDialog } from '@/components/TnDialog'
import { TnUpload } from '@/components/TnUpload'
import { ref, reactive } from 'vue'

defineOptions({ name: 'TnExample' })

const msg = useMessage()
const searchConds = ref([{ label: '状态 = 有效' }, { label: '类型 = 三方物流' }])
const onSearch = (k: string) => msg.info('搜索：' + (k || '(空)'))
const removeCond = (i: number) => searchConds.value.splice(i, 1)
const selType = ref('3p')
const selOptions = [{ label: '三方物流', value: '3p' }, { label: '承运商', value: 'carrier' }]
const signDate = ref('')
const dateRange = ref([] as string[])
const page = ref(1)
const pageSize = ref(10)
const formModel = reactive({ name: '', type: '3p', signDate: '' } as any)
const formFields = [
  { key: 'name', label: '客户全称', required: true, help: '如需变更请走列表行内「更名」按钮' },
  { key: 'type', label: '客户类型', required: true },
  { key: 'signDate', label: '成立日期', span: 2 }
]
const columns = [
  { prop: 'name', label: '客户全称', minWidth: 160 },
  { prop: 'code', label: '客户编码', width: 120 },
  { prop: 'status', label: '状态', width: 100, slot: 'status' }
]
const rows = [
  { name: '华东物流有限公司', code: 'KH-0001', status: '有效', tone: 'success' },
  { name: '华南供应链有限公司', code: 'KH-0002', status: '待审核', tone: 'warning' },
  { name: '西北仓储有限公司', code: 'KH-0003', status: '停用', tone: 'neutral' }
]
const loading = ref(false)
const drawerVisible = ref(false)
const dialogVisible = ref(false)
const checked = ref(true)
const sortNo = ref(1)
const deptId = ref(undefined as any)
const treeOptions = [
  { id: 1, name: '总部', children: [{ id: 2, name: '华东大区' }, { id: 3, name: '华南大区' }] }
]
const uploadUrl = ref('')
const uploadDisabledUrl = ref('https://example.com/demo-license.png')
</script>

<template>
  <div class="tn-example">
    <div class="ex-section">
      <h3>TnButton</h3>
      <div class="ex-row">
        <TnButton variant="primary" icon="ep:plus" @click="msg.success('新增')">新增</TnButton>
        <TnButton icon="ep:upload2">导入</TnButton>
        <TnButton icon="ep:download">导出</TnButton>
        <TnButton variant="danger" icon="ep:delete">批量删除</TnButton>
        <TnButton variant="text">修改</TnButton>
      </div>
    </div>
    <div class="ex-section">
      <h3>TnStatusTag</h3>
      <div class="ex-row">
        <TnStatusTag tone="success" text="有效" />
        <TnStatusTag tone="warning" text="待审核" />
        <TnStatusTag tone="danger" text="异常" />
        <TnStatusTag tone="info" text="处理中" />
        <TnStatusTag tone="neutral" text="停用" />
      </div>
    </div>
    <div class="ex-section">
      <h3>TnHelpTip</h3>
      <div class="ex-row"><label>客户全称<TnHelpTip text="如需变更请走列表行内「更名」按钮" /></label></div>
    </div>
    <div class="ex-section">
      <h3>TnTable</h3>
      <TnTable :columns="columns" :data="rows" :loading="loading" :ops-width="160">
        <template #status="{ row }"><TnStatusTag :tone="row.tone" :text="row.status" /></template>
        <template #ops><TnButton variant="text">修改</TnButton><TnButton variant="text">删除</TnButton></template>
      </TnTable>
      <TnPagination v-model:page="page" v-model:page-size="pageSize" :total="128" style="margin-top:12px" />
    </div>
    <div class="ex-section">
      <h3>TnSelect / TnDatePicker</h3>
      <div class="ex-row">
        <TnSelect v-model="selType" :options="selOptions" style="width:200px" />
        <TnDatePicker v-model="signDate" type="date" style="width:180px" />
        <TnDatePicker v-model="dateRange" type="daterange" style="width:260px" />
      </div>
    </div>
    <div class="ex-section">
      <h3>TnForm（字段驱动 + 说明行内展开）</h3>
      <TnForm :model="formModel" :fields="formFields" style="max-width:720px">
        <template #name="{ model }"><input v-model="model.name" class="ex-input" placeholder="请输入客户全称" /></template>
        <template #type="{ model }"><TnSelect v-model="model.type" :options="selOptions" /></template>
        <template #signDate="{ model }"><TnDatePicker v-model="model.signDate" type="date" /></template>
        <template #footer><TnButton variant="primary" @click="msg.success('保存成功')">保存</TnButton></template>
      </TnForm>
    </div>
    <div class="ex-section">
      <h3>TnInput</h3>
      <div class="ex-row" style="max-width:420px">
        <TnInput v-model="formModel.name" :maxlength="40" show-word-limit placeholder="请输入客户全称" />
      </div>
      <div class="ex-row" style="max-width:420px;margin-top:8px">
        <TnInput value="KH-0001" disabled />
      </div>
    </div>
    <div class="ex-section">
      <h3>TnSearch（查询区 + 角标 + 条件标签）</h3>
      <TnSearch
        :conditions="searchConds"
        @search="onSearch"
        @advanced="drawerVisible = true"
        @reset="searchConds = []"
        @remove-condition="removeCond"
      />
    </div>
    <div class="ex-section">
      <h3>TnDrawer / TnCheckbox / TnInputNumber / TnTreeSelect（B 方案新增四件套）</h3>
      <div class="ex-row">
        <TnButton variant="primary" @click="drawerVisible = true">打开抽屉</TnButton>
        <TnCheckbox v-model="checked" label="显示该列">显示该列</TnCheckbox>
        <TnInputNumber v-model="sortNo" :min="0" :max="9999" controls-position="right" style="width:140px" />
        <TnTreeSelect v-model="deptId" :data="treeOptions" placeholder="请选择部门" style="width:220px" />
      </div>
      <TnDrawer v-model="drawerVisible" title="高级搜索" size="680px">
        <TnForm :model="formModel" :fields="formFields">
          <template #name="{ model }"><TnInput v-model="model.name" :maxlength="40" show-word-limit /></template>
          <template #type="{ model }"><TnSelect v-model="model.type" :options="selOptions" /></template>
          <template #signDate="{ model }"><TnDatePicker v-model="model.signDate" type="date" /></template>
        </TnForm>
        <template #footer>
          <TnButton @click="drawerVisible = false">取 消</TnButton>
          <TnButton variant="primary" @click="drawerVisible = false">确 定</TnButton>
        </template>
      </TnDrawer>
    </div>
    <div class="ex-section">
      <h3>TnUpload（文件/图片上传 + 只读清单）</h3>
      <div class="ex-row" style="max-width:420px">
        <TnUpload v-model="uploadUrl" :limit="1" :file-type="['png', 'jpg', 'jpeg', 'pdf']" />
      </div>
      <div class="ex-row" style="max-width:420px;margin-top:8px">
        <TnUpload v-model="uploadDisabledUrl" :limit="1" disabled :is-show-tip="false" />
      </div>
    </div>
    <div class="ex-section">
      <h3>TnDialog（确认弹窗）</h3>
      <TnButton @click="dialogVisible = true">打开确认弹窗</TnButton>
      <TnDialog v-model="dialogVisible" title="导出确认" width="440px">
        <span>将按当前筛选条件导出数据为 .xlsx，导出为后台任务，完成后在「任务中心」下载。是否继续？</span>
        <template #footer>
          <TnButton @click="dialogVisible = false">取消</TnButton>
          <TnButton variant="primary" @click="dialogVisible = false; msg.success('已提交导出任务')">确认导出</TnButton>
        </template>
      </TnDialog>
    </div>
  </div>
</template>

<style scoped lang="scss">
.tn-example { padding: 16px; font-family: var(--tn-font); }
.ex-section { margin-bottom: 20px; }
.ex-section h3 { font-size: 14px; color: var(--tn-navy); margin: 0 0 10px; }
.ex-row { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
.ex-row label { font-size: 13px; color: var(--tn-600); }
.ex-input { width: 100%; height: var(--tn-h-ctl); padding: 0 10px; border: 1px solid var(--tn-300); border-radius: var(--tn-r-sm); font-family: var(--tn-font); font-size: var(--tn-fs-ctl); box-sizing: border-box; }
</style>
