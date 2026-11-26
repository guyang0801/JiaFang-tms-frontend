// 租户管理 · 列定义（纯常量字面量，契约 fields 的 in_list 子集；门禁 columns.ts 判据源）
// 锁定列（选择/序号/操作）恒显示恒冻结，不参与列设置（DESIGN §四）
// token 与契约字段 key 对齐；prop 与 doField 对齐
// 业务列一律 minWidth：容器变宽时按比例吃掉剩余空间（自适应），窄屏才横向滚动

export const defaultColumns = [
  { type: 'selection', width: 42, fixed: true },
  { type: 'index', label: '序号', width: 52, fixed: true },
  { prop: 'code', label: '租户编码', minWidth: 108, showOverflowTooltip: true, token: 'tenantCode', visible: true },
  { prop: 'name', label: '租户名称', minWidth: 158, slot: 'name', token: 'name', visible: true },
  { prop: 'contactName', label: '联系人', minWidth: 96, showOverflowTooltip: true, token: 'contactName', visible: true },
  { prop: 'contactMobile', label: '联系手机', minWidth: 112, showOverflowTooltip: true, token: 'contactMobile', visible: false },
  { prop: 'packageId', label: '租户套餐', minWidth: 104, slot: 'packageId', token: 'packageId', visible: true },
  { prop: 'accountCount', label: '账号额度', minWidth: 88, align: 'right', token: 'accountCount', visible: true },
  { prop: 'expireTime', label: '过期时间', minWidth: 108, slot: 'expireTime', token: 'expireTime', visible: false },
  { prop: 'status', label: '状态', minWidth: 88, slot: 'status', token: 'status', visible: true },
  { prop: 'createTime', label: '创建时间', minWidth: 148, slot: 'createTime', token: 'createTime', visible: false }
]
