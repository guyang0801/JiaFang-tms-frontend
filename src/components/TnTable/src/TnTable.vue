<script lang="ts" setup>
import { ref } from 'vue'
import { ElTable, ElTableColumn } from 'element-plus'

defineOptions({ name: 'TnTable' })

const tableRef = ref<any>(null)

/** 清空选中（配合 TnTableToolbar 的「清空」） */
const clearSelection = () => tableRef.value?.clearSelection()
defineExpose({ clearSelection })

const props = defineProps({
  // 列定义。type='selection'|'index' 为功能列；其余为业务列。
  // 业务列支持：prop/label/width/minWidth/fixed/align/showOverflowTooltip/formatter/slot/token
  // - slot: 具名插槽，作用域 { row, index, col }；不传则走 formatter 或原值
  // - token: 透传 data-token 到列（门禁字段令牌判据）
  // - formatter: (row, col) => string
  columns: { type: Array as any, default: () => [] },
  data: { type: Array as any, default: () => [] },
  loading: { type: Boolean, default: false },
  // 操作列宽度；0 表示不渲染操作列。fixed 冻结右侧。
  opsWidth: { type: Number, default: 0 },
  opsFixed: { type: [Boolean, String], default: true },
  rowKey: { type: String, default: undefined },
  // 序号列公式：(pageNo - 1) * pageSize + index + 1；不传则显示 index+1
  indexOffset: { type: Number, default: 0 },
  // selection 列是否可选：(row) => boolean
  selectable: { type: Function as any, default: undefined },
  // 表头吸顶：开启后表格内部滚动，表头固定
  stickyHeader: { type: Boolean, default: false },
  // 吸顶表格的最大高度；默认按一屏扣除页头/查询区/工具栏/分页
  maxHeight: { type: [String, Number], default: 'calc(100vh - 340px)' },
  // 表头水平对齐：默认居中；列定义可用 headerAlign 单独覆盖
  headerAlign: { type: String, default: 'center' }
})

const emit = defineEmits<{
  (e: 'selection-change', rows: any[]): void
  (e: 'row-click', row: any, column: any, event: Event): void
}>()

function handleRowClick(row: any, column: any, event: Event) {
  emit('row-click', row, column, event)
}
</script>

<template>
  <ElTable
    ref="tableRef"
    class="tn-table"
    :data="data"
    :loading="loading"
    :row-key="rowKey"
    :max-height="stickyHeader ? maxHeight : undefined"
    size="small"
    border
    v-bind="$attrs"
    @selection-change="emit('selection-change', $event)"
    @row-click="handleRowClick"
  >
    <template v-for="(c, i) in columns" :key="c.prop || c.type || i">
      <!-- 选择列 -->
      <ElTableColumn
        v-if="c.type === 'selection'"
        type="selection"
        :width="c.width || 55"
        :fixed="c.fixed || undefined"
        :selectable="selectable"
      />
      <!-- 序号列（公式：indexOffset + index + 1） -->
      <ElTableColumn
        v-else-if="c.type === 'index'"
        :label="c.label || '序号'"
        :width="c.width || 60"
        :fixed="c.fixed || undefined"
        :align="c.align || 'center'"
        :header-align="c.headerAlign || headerAlign"
      >
        <template #default="scope">{{ indexOffset + scope.$index + 1 }}</template>
      </ElTableColumn>
      <!-- 业务列 -->
      <ElTableColumn
        v-else
        :prop="c.prop"
        :label="c.label"
        :width="c.width"
        :min-width="c.minWidth"
        :fixed="c.fixed || undefined"
        :align="c.align || 'left'"
        :header-align="c.headerAlign || headerAlign"
        :show-overflow-tooltip="c.showOverflowTooltip || false"
        :data-token="c.token || undefined"
      >
        <template v-if="c.slot || c.formatter" #default="scope">
          <slot
            v-if="c.slot"
            :name="c.slot"
            :row="scope.row"
            :index="scope.$index"
            :col="c"
            :value="scope.row[c.prop]"
          ></slot>
          <span v-else>{{ c.formatter(scope.row, c) }}</span>
        </template>
      </ElTableColumn>
    </template>
    <!-- 操作列 -->
    <ElTableColumn
      v-if="opsWidth"
      label="操作"
      :width="opsWidth"
      :fixed="opsFixed"
      align="center"
      :header-align="headerAlign"
    >
      <template #default="scope">
        <slot name="ops" :row="scope.row" :index="scope.$index"></slot>
      </template>
    </ElTableColumn>
    <template #empty><slot name="empty">暂无数据</slot></template>
  </ElTable>
</template>

<style scoped lang="scss">
.tn-table {
  font-family: var(--tn-font);
  font-size: var(--tn-fs-ctl);
  :deep(th.el-table__cell) {
    background: var(--tn-thead) !important;
    color: var(--tn-900) !important;
    font-weight: 600;
  }
  :deep(.el-table__body tr:nth-child(even) > td.el-table__cell) {
    background: var(--tn-050) !important;
  }
  :deep(.el-table__body tr:hover > td.el-table__cell) {
    background: var(--tn-row-hover) !important;
  }
  :deep(.el-table__cell) {
    font-size: var(--tn-fs-ctl);
  }
}
</style>
