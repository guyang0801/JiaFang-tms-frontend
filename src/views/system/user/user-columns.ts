// 用户管理 · 列定义（纯常量字面量，契约 fields 的 in_list 子集；门禁 columns.ts 判据源）
// 锁定列（选择/序号/操作）恒显示恒冻结，不参与列设置（DESIGN §四）
// token 与契约字段 key 对齐；prop 与契约字段 name/doField 对齐（snake_case）
// 业务列一律 minWidth：容器变宽时按比例吃掉剩余空间（自适应），窄屏才横向滚动

export const defaultColumns = [
  { type: 'selection', width: 42, fixed: true },
  { type: 'index', label: '序号', width: 52, fixed: true },
  { prop: 'username', label: '账号', minWidth: 112, slot: 'username', token: 'username', visible: true },
  { prop: 'nickname', label: '姓名', minWidth: 96, slot: 'nickname', token: 'nickname', visible: true },
  { prop: 'mobile', label: '手机号', minWidth: 118, showOverflowTooltip: true, token: 'mobile', visible: true },
  { prop: 'dept_id', label: '所属组织', minWidth: 112, slot: 'dept_id', token: 'dept_id', visible: true },
  { prop: 'post_ids', label: '岗位', minWidth: 104, slot: 'post_ids', token: 'post_ids', visible: false },
  { prop: 'role_ids', label: '角色', minWidth: 128, slot: 'role_ids', token: 'role_ids', visible: true },
  { prop: 'status', label: '状态', minWidth: 88, slot: 'status', token: 'status', visible: true },
  { prop: 'expire_time', label: '到期日', minWidth: 112, slot: 'expire_time', token: 'expire_time', visible: true },
  { prop: 'account_type', label: '账号类型', minWidth: 100, slot: 'account_type', token: 'account_type', visible: false },
  { prop: 'lock_status', label: '锁定状态', minWidth: 100, slot: 'lock_status', token: 'lock_status', visible: false },
  { prop: 'create_time', label: '创建时间', minWidth: 148, slot: 'create_time', token: 'create_time', visible: false },
  { prop: 'creator', label: '操作人', minWidth: 96, slot: 'creator', token: 'creator', visible: false }
]
