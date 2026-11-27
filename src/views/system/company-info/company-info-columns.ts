// 企业信息管理 · 列定义（纯常量字面量，契约 fields 的 in_list 子集；门禁 columns.ts 判据源）
// 锁定列（选择/序号/操作）恒显示恒冻结，不参与列设置（DESIGN §四）
// token 与契约字段 key 对齐；prop 与契约 name 对齐

export const defaultColumns = [
  { type: 'selection', width: 42, fixed: true },
  { type: 'index', label: '序号', width: 52, fixed: true },
  { prop: 'name', label: '企业名称', minWidth: 168, slot: 'name', token: 'name', visible: true },
  { prop: 'code', label: '企业编码', minWidth: 120, showOverflowTooltip: true, token: 'code', visible: true },
  { prop: 'shortName', label: '企业简称', minWidth: 120, showOverflowTooltip: true, token: 'shortName', visible: true },
  { prop: 'creditCode', label: '统一社会信用代码', minWidth: 190, showOverflowTooltip: true, token: 'creditCode', visible: false },
  { prop: 'contactName', label: '联系人', minWidth: 96, slot: 'contactName', token: 'contactName', visible: true },
  { prop: 'contactPhone', label: '联系电话', minWidth: 132, slot: 'contactPhone', token: 'contactPhone', visible: true },
  { prop: 'updateTime', label: '更新时间', minWidth: 148, slot: 'updateTime', token: 'updateTime', visible: true },
  { prop: 'updaterName', label: '更新人', minWidth: 96, slot: 'updaterName', token: 'updaterName', visible: true }
]
