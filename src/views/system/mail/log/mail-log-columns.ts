// 邮件记录 · 列定义（纯常量字面量，契约 in_list 子集；锁定列不参与列设置）
export const defaultColumns = [
  { type: 'index', label: '序号', width: 52, fixed: true },
  { prop: 'toMails', label: '接收邮箱', minWidth: 200, showOverflowTooltip: true, slot: 'toMails', token: 'toMails', visible: true },
  { prop: 'userType', label: '用户类型', minWidth: 96, slot: 'userType', token: 'userType', visible: true },
  { prop: 'userId', label: '用户编号', minWidth: 92, slot: 'userId', token: 'userId', visible: true },
  { prop: 'templateTitle', label: '邮件标题', minWidth: 200, showOverflowTooltip: true, slot: 'templateTitle', token: 'templateTitle', visible: true },
  { prop: 'templateId', label: '模板编号', minWidth: 92, slot: 'templateId', token: 'templateId', visible: true },
  { prop: 'sendStatus', label: '发送状态', minWidth: 96, slot: 'sendStatus', token: 'sendStatus', visible: true },
  { prop: 'sendTime', label: '发送时间', minWidth: 148, slot: 'sendTime', token: 'sendTime', visible: true },
  { prop: 'createTime', label: '创建时间', minWidth: 148, slot: 'createTime', token: 'createTime', visible: false }
]
