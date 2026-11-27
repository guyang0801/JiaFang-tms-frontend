// 组织管理 · 枚举与选项常量（契约字段派生，页面/表单/详情共用，禁止散落硬编码）
// S5（真实接口）：树顶为每租户预置的 0 级根组织（名称=租户名），根组织按 parentId===0 判定

export interface TnOption {
  label: string
  value: number
  tone?: 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'primary'
}

/** 系统硬边界：根组织为第 0 级（系统预置），其下最多 5 级（服务端最终强制） */
export const MAX_ORG_DEPTH = 5

/** 根组织判定（S5 真实口径）：parentId === 0 即根组织；服务端同步做根组织保护 */
export const isRootOrg = (row?: any): boolean => Number(row?.parentId) === 0

export const statusOptions: TnOption[] = [
  { label: '启用', value: 1, tone: 'success' },
  { label: '停用', value: 2, tone: 'danger' }
]

export const statusMetaOf = (value?: number): TnOption =>
  statusOptions.find((o) => o.value === Number(value)) || { label: '未知', value: -1, tone: 'neutral' }

export const statusNameOf = (value?: number): string => statusMetaOf(value).label

export const depthLabelOf = (value?: number): string => {
  if (value == null) return '-'
  return Number(value) === 0 ? '第 0 级（根）' : `第 ${value} 级`
}
