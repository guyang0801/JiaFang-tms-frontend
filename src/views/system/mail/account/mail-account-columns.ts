// 邮箱账号 · 列定义（纯常量字面量，契约 in_list 子集；锁定列不参与列设置；密码不进列表）
export const defaultColumns = [
  { type: 'selection', width: 42, fixed: true },
  { type: 'index', label: '序号', width: 52, fixed: true },
  { prop: 'mail', label: '邮箱', minWidth: 190, slot: 'mail', token: 'mail', visible: true },
  { prop: 'username', label: '用户名', minWidth: 130, showOverflowTooltip: true, slot: 'username', token: 'username', visible: true },
  { prop: 'host', label: 'SMTP 服务器域名', minWidth: 170, showOverflowTooltip: true, slot: 'host', token: 'host', visible: true },
  { prop: 'port', label: 'SMTP 服务器端口', minWidth: 128, slot: 'port', token: 'port', visible: true },
  { prop: 'sslEnable', label: '是否开启 SSL', minWidth: 108, slot: 'sslEnable', token: 'sslEnable', visible: true },
  { prop: 'starttlsEnable', label: '是否开启 STARTTLS', minWidth: 140, slot: 'starttlsEnable', token: 'starttlsEnable', visible: true },
  { prop: 'createTime', label: '创建时间', minWidth: 148, slot: 'createTime', token: 'createTime', visible: false }
]
