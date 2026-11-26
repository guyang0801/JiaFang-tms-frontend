/** 高级搜索字段的操作符（如 包含/等于/开头是、等于/大于/小于、等于/晚于/早于） */
export interface TnQueryOperator {
  label: string
  value: string
}

/** 高级搜索字段定义：type 决定用哪个已登记控件渲染，页面不再自己拼控件 */
export interface TnQueryField {
  key: string
  label: string
  /** 契约字段令牌（透传 data-token）；不传等于 key */
  token?: string
  type?: 'input' | 'select' | 'date' | 'daterange' | 'number'
  placeholder?: string
  options?: { label: string; value: any }[]
  /** 占几列，默认 1；宽字段（地址、备注）给 2 */
  span?: 1 | 2
  /** 透传给控件（min/max/step/maxlength 等） */
  attrs?: Record<string, any>
  /**
   * 操作符列表。提供后该抽屉进入「操作符模式」：
   * 一字段一行 = 字段名 + 操作符下拉 + 值控件 + 清空×（与租户管理原型一致）。
   * 不提供则维持原网格模式（普通高级搜索），输出纯值，旧调用方不受影响。
   */
  operators?: TnQueryOperator[]
  /** 该字段默认操作符，缺省取 operators[0].value */
  defaultOperator?: string
}
