// 组织管理 · 列定义（纯常量字面量，契约 fields 的 in_list 子集；门禁 columns.ts 判据源）
// 锁定列（选择/序号/操作）恒显示恒冻结，不参与列设置（DESIGN §四）
// token 与契约字段 key 对齐；prop 与 doField 对齐；业务列统一 minWidth 自适应

export const defaultColumns = [
  { type: 'selection', width: 42, fixed: true },
  { type: 'index', label: '序号', width: 52, fixed: true },
  { prop: 'name', label: '组织名称', minWidth: 182, slot: 'name', token: 'name', visible: true },
  { prop: 'code', label: '组织编码', minWidth: 132, showOverflowTooltip: true, token: 'code', visible: true },
  { prop: 'parentId', label: '父节点', minWidth: 132, slot: 'parentId', token: 'parentId', visible: true },
  { prop: 'depth', label: '层级深度', minWidth: 92, slot: 'depth', token: 'depth', visible: true },
  { prop: 'status', label: '状态', minWidth: 88, slot: 'status', token: 'status', visible: true },
  { prop: 'leader', label: '负责人', minWidth: 100, showOverflowTooltip: true, token: 'leader', visible: true },
  { prop: 'sort', label: '排序', minWidth: 80, align: 'right', token: 'sort', visible: false },
  { prop: 'remark', label: '备注', minWidth: 160, showOverflowTooltip: true, token: 'remark', visible: false }
]
