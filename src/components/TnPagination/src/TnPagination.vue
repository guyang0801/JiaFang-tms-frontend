<script lang="ts" setup>
import { ElPagination } from 'element-plus'

defineOptions({ name: 'TnPagination' })

const props = defineProps({
  total: { type: Number, default: 0 },
  page: { type: Number, default: 1 },
  pageSize: { type: Number, default: 10 },
  // 完整 layout：总条数 + 每页条数 + 上下页 + 页码 + 跳页
  layout: { type: String, default: 'total, sizes, prev, pager, next, jumper' },
  pageSizes: { type: Array as any, default: () => [10, 20, 30, 50] },
  background: { type: Boolean, default: true }
})

const emit = defineEmits<{
  (e: 'update:page', v: number): void
  (e: 'update:pageSize', v: number): void
  (e: 'change', page: number, size: number): void
}>()
</script>

<template>
  <ElPagination
    class="tn-pagination"
    :total="total"
    :current-page="page"
    :page-size="pageSize"
    :layout="layout"
    :page-sizes="pageSizes"
    :background="background"
    v-bind="$attrs"
    @current-change="emit('update:page', $event); emit('change', $event, pageSize)"
    @size-change="emit('update:pageSize', $event); emit('change', page, $event)"
  />
</template>

<style scoped lang="scss">
.tn-pagination {
  font-family: var(--tn-font);
  font-size: var(--tn-fs-ctl);
}
</style>
