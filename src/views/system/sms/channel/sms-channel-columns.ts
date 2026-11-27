// 短信渠道 · 列定义（纯常量字面量，契约 in_list 子集；锁定列不参与列设置）
export const defaultColumns = [
  { type: 'selection', width: 42, fixed: true },
  { type: 'index', label: '序号', width: 52, fixed: true },
  { prop: 'signature', label: '短信签名', minWidth: 130, slot: 'signature', token: 'signature', visible: true },
  { prop: 'code', label: '渠道编码', minWidth: 96, slot: 'code', token: 'code', visible: true },
  { prop: 'status', label: '启用状态', minWidth: 88, slot: 'status', token: 'status', visible: true },
  { prop: 'apiKey', label: '短信 API 的账号', minWidth: 160, showOverflowTooltip: true, slot: 'apiKey', token: 'apiKey', visible: true },
  { prop: 'apiSecret', label: '短信 API 的密钥', minWidth: 160, showOverflowTooltip: true, slot: 'apiSecret', token: 'apiSecret', visible: true },
  { prop: 'callbackUrl', label: '短信发送回调 URL', minWidth: 180, showOverflowTooltip: true, slot: 'callbackUrl', token: 'callbackUrl', visible: true },
  { prop: 'remark', label: '备注', minWidth: 130, showOverflowTooltip: true, slot: 'remark', token: 'remark', visible: true },
  { prop: 'createTime', label: '创建时间', minWidth: 148, slot: 'createTime', token: 'createTime', visible: false }
]
