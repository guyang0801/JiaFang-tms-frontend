// 菜单管理 · 列定义（纯常量字面量，契约 fields 的 in_list 子集；门禁 columns.ts 判据源）
// 锁定列（选择/序号/操作）恒显示恒冻结，不参与列设置（DESIGN §四）
// token 与契约字段 key 对齐；prop 与 doField 对齐

export const defaultColumns = [
  { type: 'selection', width: 42, fixed: true },
  { type: 'index', label: '序号', width: 52, fixed: true },
  { prop: 'name', label: '菜单名称', minWidth: 180, slot: 'name', token: 'name', visible: true },
  { prop: 'type', label: '类型', minWidth: 80, slot: 'type', token: 'type', visible: true },
  { prop: 'icon', label: '图标', minWidth: 110, showOverflowTooltip: true, token: 'icon', visible: false },
  { prop: 'path', label: '路由地址', minWidth: 140, showOverflowTooltip: true, token: 'path', visible: true },
  { prop: 'permission', label: '权限标识', minWidth: 170, showOverflowTooltip: true, token: 'permission', visible: true },
  { prop: 'sort', label: '排序', minWidth: 70, align: 'right', token: 'sort', visible: true },
  { prop: 'status', label: '状态', minWidth: 84, slot: 'status', token: 'status', visible: true },
  { prop: 'createTime', label: '创建时间', minWidth: 148, slot: 'createTime', token: 'createTime', visible: false },
  { prop: 'creatorName', label: '操作人', minWidth: 96, slot: 'creatorName', token: 'creatorName', visible: true }
]
