// 租户管理 · 枚举与选项常量（契约字段派生，页面与表单共用，禁止散落硬编码）
// 状态口径：0 待启用 / 1 启用 / 2 停用（PRD §7 字段字典；启用中禁删、有在途业务禁停）
// 套餐口径：两档（分公司套餐 / 集团总部套餐，DEC-010），不做独立套餐管理菜单

export interface TnOption {
  label: string
  value: number
  tone?: 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'primary'
}

export const packageOptions: TnOption[] = [
  { label: '分公司套餐', value: 1, tone: 'info' },
  { label: '集团总部套餐', value: 2, tone: 'primary' }
]

export const statusOptions: TnOption[] = [
  { label: '待启用', value: 0, tone: 'warning' },
  { label: '启用', value: 1, tone: 'success' },
  { label: '停用', value: 2, tone: 'danger' }
]

export const packageNameOf = (value?: number): string =>
  packageOptions.find((o) => o.value === value)?.label || '-'

export const statusMetaOf = (value?: number): TnOption =>
  statusOptions.find((o) => o.value === value) || { label: '未知', value: -1, tone: 'neutral' }

/** 平台租户（芋道租户 1 改名「集团总部」）：无启停、无删除（PRD A-10） */
export const isPlatformTenant = (row: any): boolean => Number(row?.id) === 1
