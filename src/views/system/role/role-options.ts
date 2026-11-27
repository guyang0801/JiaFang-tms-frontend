// 角色管理 · 选项与展示元数据（纯常量；对齐芋道 RoleTypeEnum / CommonStatusEnum / SystemDataScopeEnum）
// Q-R02：数据范围沿用芋道原生五档字典；Q-R05：code 系统生成、建后锁定

export const STATUS_ENABLE = 0
export const STATUS_DISABLE = 1

export const statusOptions = [
  { label: '启用', value: STATUS_ENABLE },
  { label: '停用', value: STATUS_DISABLE }
]

export const statusMetaOf = (status: number) =>
  status === STATUS_ENABLE ? { label: '启用', tone: 'success' } : { label: '停用', tone: 'danger' }

export const ROLE_TYPE_SYSTEM = 1
export const ROLE_TYPE_CUSTOM = 2

export const roleTypeOptions = [
  { label: '内置', value: ROLE_TYPE_SYSTEM },
  { label: '自定义', value: ROLE_TYPE_CUSTOM }
]

export const roleTypeMetaOf = (type: number) =>
  type === ROLE_TYPE_SYSTEM ? { label: '内置', tone: 'neutral' } : { label: '自定义', tone: 'info' }

export const isBuiltinRole = (row: any) => row?.type === ROLE_TYPE_SYSTEM

// 数据权限五档（Q-R02：芋道原生 SystemDataScopeEnum）
export const DATA_SCOPE_ALL = 1
export const DATA_SCOPE_DEPT_CUSTOM = 2
export const DATA_SCOPE_DEPT_ONLY = 3
export const DATA_SCOPE_DEPT_AND_CHILD = 4
export const DATA_SCOPE_SELF = 5

export const dataScopeOptions = [
  { label: '全部数据', value: DATA_SCOPE_ALL },
  { label: '指定部门', value: DATA_SCOPE_DEPT_CUSTOM },
  { label: '本部门', value: DATA_SCOPE_DEPT_ONLY },
  { label: '本部门及以下', value: DATA_SCOPE_DEPT_AND_CHILD },
  { label: '仅本人', value: DATA_SCOPE_SELF }
]

export const dataScopeLabelOf = (value?: number) =>
  dataScopeOptions.find((item) => item.value === value)?.label || '全部数据'

// 功能权限树只展示可见菜单（visible=false 的隐藏菜单连同其下按钮不进树）
export const visibleMenusOf = (menus: any[]) =>
  (menus || []).filter((menu: any) => menu.visible !== false)
