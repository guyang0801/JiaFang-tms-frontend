// 消息记录 · 列定义（纯常量字面量，契约 in_list 子集；锁定列不参与列设置）
export const defaultColumns = [
  { type: 'selection', width: 42, fixed: true },
  { type: 'index', label: '序号', width: 52, fixed: true },
  { prop: 'userType', label: '用户类型', minWidth: 100, slot: 'userType', token: 'userType', visible: true },
  { prop: 'userId', label: '用户编号', minWidth: 92, slot: 'userId', token: 'userId', visible: true },
  { prop: 'templateCode', label: '模板编码', minWidth: 150, showOverflowTooltip: true, slot: 'templateCode', token: 'templateCode', visible: true },
  { prop: 'templateNickname', label: '发送人名称', minWidth: 120, slot: 'templateNickname', token: 'templateNickname', visible: true },
  { prop: 'templateContent', label: '模板内容', minWidth: 220, showOverflowTooltip: true, slot: 'templateContent', token: 'templateContent', visible: true },
  { prop: 'templateType', label: '模板类型', minWidth: 96, slot: 'templateType', token: 'templateType', visible: true },
  { prop: 'readStatus', label: '是否已读', minWidth: 92, slot: 'readStatus', token: 'readStatus', visible: true },
  { prop: 'readTime', label: '阅读时间', minWidth: 148, slot: 'readTime', token: 'readTime', visible: false },
  { prop: 'createTime', label: '发送时间', minWidth: 148, slot: 'createTime', token: 'createTime', visible: true }
]
