// 菜单管理 · 枚举与选项常量（契约字段派生，页面/表单/详情共用，禁止散落硬编码）
// 类型沿用芋道 MenuTypeEnum（1 目录 / 2 菜单 / 3 按钮）；状态沿用 CommonStatusEnum（0 启用 / 1 停用）

export interface TnOption {
  label: string
  value: number
  tone?: 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'primary'
}

export const MENU_TYPE_DIRECTORY = 1
export const MENU_TYPE_MENU = 2
export const MENU_TYPE_BUTTON = 3

export const menuTypeOptions: TnOption[] = [
  { label: '目录', value: MENU_TYPE_DIRECTORY, tone: 'primary' },
  { label: '菜单', value: MENU_TYPE_MENU, tone: 'success' },
  { label: '按钮', value: MENU_TYPE_BUTTON, tone: 'info' }
]

export const menuTypeMetaOf = (value?: number): TnOption =>
  menuTypeOptions.find((o) => o.value === Number(value)) || { label: '未知', value: -1, tone: 'neutral' }

export const menuTypeNameOf = (value?: number): string => menuTypeMetaOf(value).label

export const visibleOptions: TnOption[] = [
  { label: '显示', value: 1, tone: 'success' },
  { label: '隐藏', value: 0, tone: 'neutral' }
]

export const keepAliveOptions: TnOption[] = [
  { label: '缓存', value: 1, tone: 'success' },
  { label: '不缓存', value: 0, tone: 'neutral' }
]

export const alwaysShowOptions: TnOption[] = [
  { label: '总是显示', value: 1, tone: 'success' },
  { label: '跟随默认', value: 0, tone: 'neutral' }
]

export const boolMetaOf = (value?: number | boolean): TnOption =>
  (value === 1 || value === true ? { label: '是', value: 1, tone: 'success' } : { label: '否', value: 0, tone: 'neutral' })
