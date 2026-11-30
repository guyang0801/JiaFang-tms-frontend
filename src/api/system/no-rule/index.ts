import request from '@/config/axios'

// 单据编号规则 VO（DEC-NR-004：ruleType 预留 BILL/ENTITY，本期仅 BILL 落地）
export interface NoRuleVO {
  id?: number
  code: string
  name: string
  ruleType: string
  includeCompany: number
  prefix: string
  dateFormat: string
  separator: string
  serialDigits: number
  serialNext?: number
  status: number
  remark: string
  createTime?: Date | string
  creatorName?: string
}

export interface NoRuleQueryCondition {
  field: string
  op: string
  value?: any
  value2?: any
}

export interface NoRulePageReqVO extends PageParam {
  /** 多关键字：单据类型编码/名称，逗号分隔 */
  keyword?: string
  name?: string
  prefix?: string
  status?: number
  /** 高级搜索结构化条件，由后端统一翻译为 SQL */
  conditions?: NoRuleQueryCondition[]
}

export interface NoRulePreviewReqVO {
  code: string
  includeCompany: number
  prefix: string
  dateFormat: string
  separator: string
  serialDigits: number
}

export interface NoRuleExportTaskVO {
  id: string
  status: '处理中' | '成功' | '失败'
  fileName: string
  summary: string
  downloadUrl?: string
}

// 查询编号规则列表
export const getNoRulePage = async (params: NoRulePageReqVO) => {
  return await request.get({ url: '/system/no-rule/page', params })
}

// 查询编号规则详情
export const getNoRule = async (id: number) => {
  return await request.get({ url: '/system/no-rule/get?id=' + id })
}

// 新增编号规则
export const createNoRule = async (data: NoRuleVO) => {
  return await request.post({ url: '/system/no-rule/create', data })
}

// 修改编号规则（改规则仅对新单生效，历史单号不回刷）
export const updateNoRule = async (data: NoRuleVO) => {
  return await request.put({ url: '/system/no-rule/update', data })
}

// 预览下一个编号（只读，不动流水）
export const previewNoRule = async (data: NoRulePreviewReqVO) => {
  return await request.post<{ preview: string }>({ url: '/system/no-rule/preview', data })
}

// 供业务模块调用的统一取号接口（本页面不调用，能力登记用）
export const generateNo = async (code: string) => {
  return await request.post<string>({ url: '/system/no-rule/generate', data: { code } })
}

// 提交异步导出任务
export const createExportTask = async (params: NoRulePageReqVO) => {
  return await request.post<NoRuleExportTaskVO>({ url: '/system/no-rule/export-task', data: params })
}

// 查询异步导出任务
export const getExportTask = async (id: string) => {
  return await request.get<NoRuleExportTaskVO>({ url: `/system/no-rule/export-task/${id}` })
}

// 下载异步导出任务结果
export const downloadExportTask = async (id: string) => {
  return await request.download({ url: `/system/no-rule/export-task/${id}/download` })
}
