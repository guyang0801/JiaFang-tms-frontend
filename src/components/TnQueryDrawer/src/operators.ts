import type { TnQueryOperator } from './types'

/** 所有操作符的后端协议值（与 TenantQueryConditionVO.op 一一对应） */
export const TN_QUERY_OPS = {
  EQ: 'eq',
  NE: 'ne',
  LIKE: 'like',
  NOT_LIKE: 'notLike',
  STARTS_WITH: 'startsWith',
  ENDS_WITH: 'endsWith',
  GT: 'gt',
  GTE: 'gte',
  LT: 'lt',
  LTE: 'lte',
  BETWEEN: 'between',
  IN: 'in',
  NOT_IN: 'notIn',
  IS_NULL: 'isNull',
  IS_NOT_NULL: 'isNotNull'
} as const

/** 文本：黄金件 6 态 + 开头是/结尾是 */
export const OP_TEXT: TnQueryOperator[] = [
  { label: '包含', value: TN_QUERY_OPS.LIKE },
  { label: '不包含', value: TN_QUERY_OPS.NOT_LIKE },
  { label: '等于', value: TN_QUERY_OPS.EQ },
  { label: '不等于', value: TN_QUERY_OPS.NE },
  { label: '开头是', value: TN_QUERY_OPS.STARTS_WITH },
  { label: '结尾是', value: TN_QUERY_OPS.ENDS_WITH },
  { label: '为空', value: TN_QUERY_OPS.IS_NULL },
  { label: '不为空', value: TN_QUERY_OPS.IS_NOT_NULL }
]

/** 数值：补齐边界与区间 */
export const OP_NUMBER: TnQueryOperator[] = [
  { label: '等于', value: TN_QUERY_OPS.EQ },
  { label: '不等于', value: TN_QUERY_OPS.NE },
  { label: '大于', value: TN_QUERY_OPS.GT },
  { label: '大于等于', value: TN_QUERY_OPS.GTE },
  { label: '小于', value: TN_QUERY_OPS.LT },
  { label: '小于等于', value: TN_QUERY_OPS.LTE },
  { label: '介于', value: TN_QUERY_OPS.BETWEEN },
  { label: '为空', value: TN_QUERY_OPS.IS_NULL },
  { label: '不为空', value: TN_QUERY_OPS.IS_NOT_NULL }
]

/** 日期：黄金件区间基线 + 边界与空判 */
export const OP_DATE: TnQueryOperator[] = [
  { label: '介于', value: TN_QUERY_OPS.BETWEEN },
  { label: '等于', value: TN_QUERY_OPS.EQ },
  { label: '晚于', value: TN_QUERY_OPS.GT },
  { label: '不早于', value: TN_QUERY_OPS.GTE },
  { label: '早于', value: TN_QUERY_OPS.LT },
  { label: '不晚于', value: TN_QUERY_OPS.LTE },
  { label: '为空', value: TN_QUERY_OPS.IS_NULL },
  { label: '不为空', value: TN_QUERY_OPS.IS_NOT_NULL }
]

/** 枚举单选：等于 + 不等于 */
export const OP_ENUM: TnQueryOperator[] = [
  { label: '等于', value: TN_QUERY_OPS.EQ },
  { label: '不等于', value: TN_QUERY_OPS.NE }
]

/** 无需输入值的操作符 */
export const NO_VALUE_OPS = new Set<string>([TN_QUERY_OPS.IS_NULL, TN_QUERY_OPS.IS_NOT_NULL])

/** 需要第二个值的操作符 */
export const needsSecondValue = (op?: string) => op === TN_QUERY_OPS.BETWEEN
