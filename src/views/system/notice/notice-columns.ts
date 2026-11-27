// 通知公告 · 列定义（纯常量字面量，契约 in_list 子集；锁定列不参与列设置）
export const defaultColumns = [
  { type: 'selection', width: 42, fixed: true },
  { type: 'index', label: '序号', width: 52, fixed: true },
  { prop: 'id', label: '公告编号', minWidth: 88, visible: true },
  { prop: 'title', label: '公告标题', minWidth: 220, showOverflowTooltip: true, slot: 'title', token: 'title', visible: true },
  { prop: 'type', label: '公告类型', minWidth: 96, slot: 'type', token: 'type', visible: true },
  { prop: 'status', label: '状态', minWidth: 88, slot: 'status', token: 'status', visible: true },
  { prop: 'creatorName', label: '操作人', minWidth: 96, slot: 'creatorName', token: 'creatorName', visible: true },
  { prop: 'createTime', label: '创建时间', minWidth: 148, slot: 'createTime', token: 'createTime', visible: true }
]
