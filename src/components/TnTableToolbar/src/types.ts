/** 批量动作定义：variant 沿用 TnButton 的 primary | default | danger | text */
export interface TnToolbarAction {
  key: string
  label: string
  variant?: 'primary' | 'default' | 'danger' | 'text'
  icon?: string
  /** 前置竖线分隔符（主按钮条模式下用于分组） */
  divider?: boolean
  /** 常驻可用：不受「未选中禁用」限制（仅导入/导出等非批量动作使用） */
  always?: boolean
  /** 仅显示图标 */
  iconOnly?: boolean
}

/** 主按钮（如新建），常驻且 primary 样式，点击以 key 回填 action 事件 */
export interface TnToolbarPrimaryAction {
  key: string
  label: string
  icon?: string
  /** 置灰禁用（如「必须先从左侧树选中节点」） */
  disabled?: boolean
  /** 禁用时悬浮提示 */
  disabledTip?: string
}
