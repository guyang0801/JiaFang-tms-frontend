import request from '@/config/axios'

// 操作日志与审计 · 通用导出任务 API（DEC-LOG-003 泛化端点，S5 落后端）
// 操作日志 / 登录日志查询复用芋道原生 API（@/api/system/operatelog、@/api/system/loginLog），
// 查询参数按原生 PageReqVO 平铺字段（用户 2026-11-27 指示：尽量和芋道原生逻辑保持一致）。

export interface ExportTaskVO {
  /** 任务编号（后端内存任务为字符串 id，如 export-1719…；禁 Number() 转换） */
  id: string
  exporterName?: string
  sourceModule?: string
  filterCondition?: string
  exportCount?: number
  taskStatus?: '处理中' | '成功' | '失败'
  fileName?: string
  masked?: boolean
  failReason?: string
  createTime?: string
  finishTime?: string
}

export interface ExportTaskSubmitVO {
  /** 来源模块标识（如 operate-log / login-log / export-task） */
  sourceModule: string
  /** 导出文件名 */
  fileName: string
  /** 提交时的筛选条件快照 */
  filterCondition?: string
  /** 原生口径查询参数快照（后端按快照生成文件） */
  params?: Record<string, any>
}

export const getExportTaskPage = async (params: Record<string, any>) => {
  return await request.get({ url: '/system/export-task/page', params })
}

export const getExportTask = async (id: string) => {
  return await request.get({ url: '/system/export-task/get', params: { id } })
}

// 提交通用异步导出任务（三 Tab 卡头「导出」统一走这里；禁前端同步导出）
export const createExportTask = async (data: ExportTaskSubmitVO) => {
  return await request.post<ExportTaskVO>({ url: '/system/export-task/create', data })
}

// 下载通用导出任务结果文件
export const downloadExportTask = async (id: string) => {
  return await request.download({ url: '/system/export-task/download', params: { id } })
}
