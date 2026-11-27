// 字典管理 · 枚举与选项常量（契约字段派生，页面与表单共用，禁止散落硬编码）
// 状态口径：0 启用 / 1 停用（CommonStatusEnum，DEC-DICT-001 复用原生两态）
// 颜色样式白名单：语义色六选一，不开放任意色（PRD §13.2，UI 正本 §八语义色纪律）

export interface TnOption {
  label: string
  value: number | string
  tone?: 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'primary'
}

export const statusOptions: TnOption[] = [
  { label: '启用', value: 0, tone: 'success' },
  { label: '停用', value: 1, tone: 'danger' }
]

export const statusMetaOf = (value?: number): TnOption =>
  statusOptions.find((o) => o.value === value) || { label: '未知', value: -1, tone: 'neutral' }

export const colorTypeOptions: TnOption[] = [
  { label: '默认（中性）', value: 'default', tone: 'neutral' },
  { label: '主色', value: 'primary', tone: 'primary' },
  { label: '成功', value: 'success', tone: 'success' },
  { label: '信息', value: 'info', tone: 'info' },
  { label: '警告', value: 'warning', tone: 'warning' },
  { label: '危险', value: 'danger', tone: 'danger' }
]

export const colorMetaOf = (value?: string): TnOption =>
  colorTypeOptions.find((o) => o.value === value) || { label: '默认', value: 'default', tone: 'neutral' }

// 系统预置字典类型白名单（DEC-DICT-004/007，与后端 DictConstants 同源口径）；
// 真接口不返回 preset 字段，前端按 type 推导锁定态与分级拦截
export const PRESET_DICT_TYPES: string[] = ['tms_order_status', 'common_status']

export const isPresetType = (type?: string): boolean =>
  !!type && PRESET_DICT_TYPES.includes(type)
