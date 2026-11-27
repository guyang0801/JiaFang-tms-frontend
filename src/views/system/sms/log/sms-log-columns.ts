// 短信日志 · 列定义（纯常量字面量，契约 in_list 子集；锁定列不参与列设置）
export const defaultColumns = [
  { type: 'index', label: '序号', width: 52, fixed: true },
  { prop: 'mobile', label: '手机号', minWidth: 120, slot: 'mobile', token: 'mobile', visible: true },
  { prop: 'userType', label: '用户类型', minWidth: 96, slot: 'userType', token: 'userType', visible: true },
  { prop: 'userId', label: '用户编号', minWidth: 92, slot: 'userId', token: 'userId', visible: true },
  { prop: 'templateContent', label: '短信内容', minWidth: 220, showOverflowTooltip: true, slot: 'templateContent', token: 'templateContent', visible: true },
  { prop: 'sendStatus', label: '发送状态', minWidth: 96, slot: 'sendStatus', token: 'sendStatus', visible: true },
  { prop: 'sendTime', label: '发送时间', minWidth: 148, slot: 'sendTime', token: 'sendTime', visible: false },
  { prop: 'receiveStatus', label: '接收状态', minWidth: 96, slot: 'receiveStatus', token: 'receiveStatus', visible: true },
  { prop: 'receiveTime', label: '接收时间', minWidth: 148, slot: 'receiveTime', token: 'receiveTime', visible: false },
  { prop: 'channelCode', label: '短信渠道', minWidth: 130, slot: 'channelCode', token: 'channelCode', visible: true },
  { prop: 'templateId', label: '模板编号', minWidth: 92, slot: 'templateId', token: 'templateId', visible: true },
  { prop: 'templateType', label: '短信类型', minWidth: 96, slot: 'templateType', token: 'templateType', visible: true },
  { prop: 'createTime', label: '创建时间', minWidth: 148, slot: 'createTime', token: 'createTime', visible: true }
]
