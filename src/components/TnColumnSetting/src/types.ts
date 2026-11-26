/** 冻结方向：'' = 不固定；left/right = 固定到左/右 */
export type TnFixedSide = 'left' | 'right' | ''

/** 列设置里的业务列定义：只允许业务列进列设置；选择/序号/操作属于锁定列 */
export interface TnColumnItem {
  prop: string
  label: string
  /** 锁定列的固定方向（仅用于锁定区展示标签） */
  fixed?: TnFixedSide
}

/** 每列冻结状态：prop → 冻结方向 */
export type TnFixedMap = Record<string, TnFixedSide>
