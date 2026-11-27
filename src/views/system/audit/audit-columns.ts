// 操作日志与审计 · 列定义（纯常量字面量，契约 fields 的 in_list 子集；门禁 columns.ts 判据源）
// 三 Tab 各一组：defaultColumns=操作日志（Tab1 主列组）/ loginLogColumns / exportTaskColumns
// 锁定列（序号/操作）恒显示恒冻结，不参与列设置（DESIGN §四）；token 与契约字段 key 对齐
// 只读视图：无选择列、无批量操作（PRD §6 只读裁剪，冻结稿确认）

export const defaultColumns = [
  { type: 'index', label: '序号', width: 52, fixed: true },
  { prop: 'id', label: '日志编号', width: 92, align: 'right', token: 'id', visible: true },
  { prop: 'userName', label: '操作人', minWidth: 100, slot: 'userName', token: 'userName', visible: true },
  { prop: 'type', label: '操作模块', minWidth: 104, showOverflowTooltip: true, token: 'type', visible: true },
  { prop: 'subType', label: '操作名', minWidth: 112, showOverflowTooltip: true, token: 'subType', visible: true },
  { prop: 'action', label: '操作内容', minWidth: 240, showOverflowTooltip: true, slot: 'action', token: 'action', visible: true },
  { prop: 'bizId', label: '业务编号', width: 92, align: 'right', token: 'bizId', visible: false },
  { prop: 'userIp', label: '操作IP', minWidth: 116, token: 'userIp', visible: true },
  { prop: 'createTime', label: '操作时间', minWidth: 148, slot: 'createTime', token: 'createTime', visible: true }
]

export const loginLogColumns = [
  { type: 'index', label: '序号', width: 52, fixed: true },
  { prop: 'id', label: '日志编号', width: 92, align: 'right', token: 'id', visible: true },
  { prop: 'logType', label: '登录类型', minWidth: 104, slot: 'logType', token: 'logType', visible: true },
  { prop: 'username', label: '用户账号', minWidth: 116, slot: 'username', token: 'username', visible: true },
  { prop: 'result', label: '登录结果', minWidth: 96, slot: 'result', token: 'result', visible: true },
  { prop: 'userIp', label: '登录IP', minWidth: 116, token: 'userIp', visible: true },
  { prop: 'userAgent', label: '浏览器UA', minWidth: 220, showOverflowTooltip: true, token: 'userAgent', visible: false },
  { prop: 'createTime', label: '登录时间', minWidth: 148, slot: 'createTime', token: 'createTime', visible: true }
]

export const exportTaskColumns = [
  { type: 'index', label: '序号', width: 52, fixed: true },
  { prop: 'id', label: '任务编号', width: 96, align: 'right', token: 'id', visible: true },
  { prop: 'exporterName', label: '导出人', minWidth: 100, token: 'exporterName', visible: true },
  { prop: 'sourceModule', label: '来源模块', minWidth: 124, showOverflowTooltip: true, token: 'sourceModule', visible: true },
  { prop: 'exportCount', label: '导出条数', minWidth: 92, align: 'right', token: 'exportCount', visible: true },
  { prop: 'taskStatus', label: '任务状态', minWidth: 96, slot: 'taskStatus', token: 'taskStatus', visible: true },
  { prop: 'fileName', label: '文件名', minWidth: 168, showOverflowTooltip: true, token: 'fileName', visible: true },
  { prop: 'masked', label: '脱敏标记', minWidth: 96, slot: 'masked', token: 'masked', visible: true },
  { prop: 'createTime', label: '提交时间', minWidth: 148, slot: 'createTime', token: 'createTime', visible: true },
  { prop: 'finishTime', label: '完成时间', minWidth: 148, token: 'finishTime', visible: false }
]
