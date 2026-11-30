// 单据编号规则 · 列定义（纯常量字面量，契约 fields 的 in_list 子集；门禁 columns.ts 判据源）
// 锁定列（选择/序号/操作）恒显示恒冻结，不参与列设置（DESIGN §四）
// token 与契约字段 key 对齐；prop 与 doField 对齐

export const defaultColumns = [
  { type: 'selection', width: 42, fixed: true },
  { type: 'index', label: '序号', width: 52, fixed: true },
  { prop: 'code', label: '单据类型编码', minWidth: 130, showOverflowTooltip: true, token: 'code', visible: true },
  { prop: 'name', label: '单据类型名称', minWidth: 132, slot: 'name', token: 'name', visible: true },
  { prop: 'ruleType', label: '规则类型', minWidth: 96, slot: 'ruleType', token: 'ruleType', visible: true },
  { prop: 'includeCompany', label: '含公司段', minWidth: 88, slot: 'includeCompany', token: 'includeCompany', visible: true },
  { prop: 'prefix', label: '编号前缀', minWidth: 92, token: 'prefix', visible: true },
  { prop: 'dateFormat', label: '日期格式', minWidth: 100, token: 'dateFormat', visible: true },
  { prop: 'separator', label: '分隔符', minWidth: 80, slot: 'separator', token: 'separator', visible: true },
  { prop: 'serialDigits', label: '流水位数', minWidth: 88, align: 'right', token: 'serialDigits', visible: true },
  { prop: 'serialNext', label: '当前流水', minWidth: 92, align: 'right', slot: 'serialNext', token: 'serialNext', visible: true },
  { prop: 'status', label: '状态', minWidth: 88, slot: 'status', token: 'status', visible: true },
  { prop: 'createTime', label: '创建时间', minWidth: 148, slot: 'createTime', token: 'createTime', visible: false },
  { prop: 'creatorName', label: '操作人', minWidth: 96, slot: 'creatorName', token: 'creatorName', visible: true }
]
