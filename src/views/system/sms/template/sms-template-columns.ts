// 短信模板 · 列定义（纯常量字面量，契约 in_list 子集；锁定列不参与列设置）
export const defaultColumns = [
  { type: 'selection', width: 42, fixed: true },
  { type: 'index', label: '序号', width: 52, fixed: true },
  { prop: 'name', label: '模板名称', minWidth: 148, slot: 'name', token: 'name', visible: true },
  { prop: 'code', label: '模板编码', minWidth: 150, showOverflowTooltip: true, slot: 'code', token: 'code', visible: true },
  { prop: 'channelId', label: '短信渠道', minWidth: 120, slot: 'channelId', token: 'channelId', visible: true },
  { prop: 'content', label: '模板内容', minWidth: 200, showOverflowTooltip: true, slot: 'content', token: 'content', visible: true },
  { prop: 'type', label: '短信类型', minWidth: 96, slot: 'type', token: 'type', visible: true },
  { prop: 'apiTemplateId', label: '渠道模板编号', minWidth: 140, showOverflowTooltip: true, slot: 'apiTemplateId', token: 'apiTemplateId', visible: true },
  { prop: 'status', label: '状态', minWidth: 88, slot: 'status', token: 'status', visible: true },
  { prop: 'remark', label: '备注', minWidth: 140, showOverflowTooltip: true, slot: 'remark', token: 'remark', visible: true },
  { prop: 'createTime', label: '创建时间', minWidth: 148, slot: 'createTime', token: 'createTime', visible: false }
]
