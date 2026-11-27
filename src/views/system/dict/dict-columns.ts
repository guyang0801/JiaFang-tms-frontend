// 字典管理 · 列定义（纯常量字面量，契约 fields 的 in_list 子集；门禁 columns.ts 判据源）
// 双栏：defaultColumns=左栏字典类型，defaultDataColumns=右栏字典数据（DEC-DICT-005 双栏联动）
// 锁定列（序号/操作）恒显示恒冻结，不参与列设置（DESIGN §四）
// token 与契约字段 key 对齐；prop 与 doField 对齐

export const defaultColumns = [
  { type: 'index', label: '序号', width: 52, fixed: true },
  { prop: 'id', label: '字典编号', minWidth: 84, align: 'right', token: '', visible: true },
  { prop: 'name', label: '字典名称', minWidth: 148, slot: 'name', token: 'name', visible: true },
  { prop: 'type', label: '字典类型', minWidth: 132, showOverflowTooltip: true, slot: 'type', token: 'type', visible: true },
  { prop: 'status', label: '状态', minWidth: 88, slot: 'status', token: 'status', visible: true },
  { prop: 'remark', label: '备注', minWidth: 150, showOverflowTooltip: true, token: 'remark', visible: true },
  { prop: 'createTime', label: '创建时间', minWidth: 148, slot: 'createTime', token: 'createTime', visible: true },
  { prop: 'creatorName', label: '操作人', minWidth: 92, slot: 'creatorName', token: 'creatorName', visible: false }
]

export const defaultDataColumns = [
  { type: 'index', label: '序号', width: 52, fixed: true },
  { prop: 'id', label: '数据编号', minWidth: 84, align: 'right', token: '', visible: true },
  { prop: 'label', label: '字典标签', minWidth: 128, slot: 'label', token: 'label', visible: true },
  { prop: 'value', label: '字典键值', minWidth: 120, showOverflowTooltip: true, slot: 'value', token: 'value', visible: true },
  { prop: 'sort', label: '排序', minWidth: 72, align: 'right', token: 'sort', visible: true },
  { prop: 'status', label: '状态', minWidth: 88, slot: 'dataStatus', token: 'status', visible: true },
  { prop: 'colorType', label: '颜色样式', minWidth: 96, slot: 'colorType', token: 'colorType', visible: true },
  { prop: 'remark', label: '备注', minWidth: 140, showOverflowTooltip: true, token: 'remark', visible: false },
  { prop: 'createTime', label: '创建时间', minWidth: 148, slot: 'dataCreateTime', token: 'createTime', visible: false },
  { prop: 'creatorName', label: '操作人', minWidth: 92, slot: 'dataCreatorName', token: 'creatorName', visible: false }
]
