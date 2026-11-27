<script lang="ts" setup>
// 行政区划（地区管理）· 只读树表页（配方页：data-recipe + 契约令牌/语义区 + 静态列常量）
// 口径来源：DESIGN.md §四/§六 + 产品需求-行政区划 V1.2（DEC-AREA-002/003/006）
// 外壳按项目正本重做：卡头复用黄金实现样式，表格走登记件 TnTable（树模式，$attrs 透传 tree-props）
// 页面层只调用组件库登记件，禁裸 el-*（prototype_gate 第②层 BLOCK）
import { onMounted, ref } from 'vue'
import { TnButton } from '@/components/TnButton'
import { TnTable } from '@/components/TnTable'
import * as AreaApi from '@/api/system/area'
import { defaultColumns } from './area-columns'
import AreaForm from './AreaForm.vue'

defineOptions({ name: 'SystemArea' })

const loading = ref(false)
const list = ref<any[]>([])

/* ---------- 列定义（纯常量，来自 area-columns.ts；只读两列，无锁定/操作列） ---------- */
const columns = defaultColumns

/* ---------- 地区树：进页一次拉全量（/system/area/tree），树表内滚动无分页 ---------- */
const getList = async () => {
  loading.value = true
  try {
    list.value = await AreaApi.getAreaTree()
  } finally {
    loading.value = false
  }
}

/* ---------- IP 查询（DEC-AREA-002 保留）：弹窗为登记件 TnDialog ---------- */
const formRef = ref()
const openForm = () => formRef.value?.open()

onMounted(() => {
  getList()
})
</script>

<template>
  <div class="app-container area-page" data-recipe="list-drawer">
    <!-- 列表：标题在左，唯一操作（IP 查询）同行在右 -->
    <section class="area-card">
      <div class="area-card-head" data-gate="areaTree">
        <div class="area-card-title">
          全部地区
          <span class="area-card-sub">全国行政区划（省 / 市 / 区县）· 只读字典，随框架版本升级</span>
        </div>
        <div class="area-card-actions">
          <TnButton variant="primary" plain @click="openForm">IP 查询</TnButton>
        </div>
      </div>

      <TnTable
        :columns="columns"
        :data="list"
        :loading="loading"
        row-key="id"
        :tree-props="{ children: 'children' }"
        :ops-width="0"
        sticky-header
        data-covers="id,name"
      >
        <template #empty>
          <div class="area-empty">
            <p>暂无地区数据</p>
          </div>
        </template>
      </TnTable>
    </section>

    <!-- IP 查询弹窗：登记件 TnDialog + TnForm（DEC-AREA-002） -->
    <AreaForm ref="formRef" />
  </div>
</template>

<style scoped lang="scss">
.area-page {
  padding: var(--page-pad);
  background: var(--tn-050);
  font-family: var(--tn-font);
}

.area-card {
  padding: 14px 16px;
  border: 1px solid var(--tn-200);
  border-radius: var(--tn-radius-lg);
  background: var(--tn-0);
  box-shadow: var(--shadow);
}

.area-card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
  flex-wrap: nowrap;
}

.area-card-title {
  display: flex;
  align-items: center;
  gap: 8px;
  margin: 0;
  color: var(--tn-900);
  font-size: var(--fs-title);
  font-weight: 600;

  &::before {
    content: '';
    width: 3px;
    height: 14px;
    border-radius: 1px;
    background: var(--tn-grad-brand);
  }
}

.area-card-sub {
  color: var(--tn-600);
  font-size: var(--fs-mini);
  font-weight: 400;
}

.area-empty {
  padding: 28px 0 22px;
  color: var(--tn-600);
  font-size: var(--fs-aux);

  p {
    margin: 0;
  }
}

.area-card :deep(.el-table .cell) {
  white-space: nowrap;
  text-overflow: ellipsis;
}
</style>
