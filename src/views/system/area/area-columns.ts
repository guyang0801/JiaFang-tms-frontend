// 行政区划 · 列定义（纯常量字面量，契约 fields 的 in_list 子集；门禁 columns.ts 判据源）
// 只读树表：无选择/序号/操作列，无列设置（PRD §13 列设置不适用口径）
// token 与契约字段 key 对齐；prop 与 doField 对齐

export const defaultColumns = [
  { prop: 'id', label: '编号', width: 220, token: 'id', visible: true },
  { prop: 'name', label: '地名', minWidth: 240, token: 'name', visible: true }
]
