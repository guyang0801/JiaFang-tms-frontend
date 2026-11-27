// 我的站内信 · 列定义（纯常量字面量，契约 in_list 子集；锁定列不参与列设置）
export const defaultColumns = [
  { type: 'selection', width: 42, fixed: true },
  { type: 'index', label: '序号', width: 52, fixed: true },
  { prop: 'templateNickname', label: '发送人名称', minWidth: 120, slot: 'templateNickname', token: 'templateNickname', visible: true },
  { prop: 'createTime', label: '发送时间', minWidth: 148, slot: 'createTime', token: 'createTime', visible: true },
  { prop: 'templateType', label: '类型', minWidth: 96, slot: 'templateType', token: 'templateType', visible: true },
  { prop: 'templateContent', label: '消息内容', minWidth: 220, showOverflowTooltip: true, slot: 'templateContent', token: 'templateContent', visible: true },
  { prop: 'readStatus', label: '是否已读', minWidth: 92, slot: 'readStatus', token: 'readStatus', visible: true },
  { prop: 'readTime', label: '阅读时间', minWidth: 148, slot: 'readTime', token: 'readTime', visible: true }
]
