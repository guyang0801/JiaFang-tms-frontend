import request from '@/config/axios'

export interface TenantVO {
  id: number
  /** 租户编码：登录标识（DEC-008），全局唯一，删除不回收 */
  code?: string
  name: string
  contactName: string
  contactMobile: string
  /** 0 待启用 / 1 启用 / 2 停用 */
  status: number
  domain?: string
  packageId: number
  username?: string
  password?: string
  expireTime?: Date | string
  accountCount?: number
  remark?: string
  creator?: string
  creatorName?: string
  createTime?: Date | string
}

export interface TenantQueryCondition {
  field: string
  op: string
  value?: any
  value2?: any
}

export interface TenantPageReqVO extends PageParam {
  /** 多关键字：编码/名称/联系人/手机，逗号分隔 */
  keyword?: string
  code?: string
  name?: string
  contactName?: string
  contactMobile?: string
  packageId?: number
  status?: number
  createTime?: Date[] | string[]
  /** 高级搜索结构化条件，由后端统一翻译为 SQL */
  conditions?: TenantQueryCondition[]
}

export interface TenantExportTaskVO {
  id: string
  status: '处理中' | '成功' | '失败'
  fileName: string
  summary: string
  downloadUrl?: string
}

export interface TenantImportResultVO {
  successCount: number
  skipCount: number
  failureRows?: { rowNo: number; reason: string }[]
}

export interface TenantPackageSimpleVO {
  id: number
  name: string
}

// 查询租户列表
export const getTenantPage = (params: TenantPageReqVO) => {
  return request.get({ url: '/system/tenant/page', params })
}

// 查询租户详情
export const getTenant = (id: number) => {
  return request.get({ url: '/system/tenant/get?id=' + id })
}

// 获取租户精简信息列表
export const getTenantList = () => {
  return request.get({ url: '/system/tenant/simple-list' })
}

// 租户套餐精简列表（后端只返回启用态）：表单/高级搜索下拉与套餐名称映射的唯一来源，禁止写死套餐自增 id
export const getSimpleTenantPackageList = () => {
  return request.get<TenantPackageSimpleVO[]>({ url: '/system/tenant-package/get-simple-list' })
}

// 新增租户
export const createTenant = (data: TenantVO) => {
  return request.post({ url: '/system/tenant/create', data })
}

// 修改租户
export const updateTenant = (data: TenantVO) => {
  return request.put({ url: '/system/tenant/update', data })
}

// 更新租户状态（启停）：走专用状态端点，服务端做状态机校验
export const updateTenantStatus = (id: number, status: number) => {
  return request.put({ url: '/system/tenant/update-status', params: { id, status } })
}

// 删除租户
export const deleteTenant = (id: number) => {
  return request.delete({ url: '/system/tenant/delete?id=' + id })
}

// 批量删除租户
export const deleteTenantList = (ids: number[]) => {
  return request.delete({ url: '/system/tenant/delete-list', params: { ids: ids.join(',') } })
}

// 批量导入租户
export const importTenant = (file: File) => {
  const data = new FormData()
  data.append('file', file)
  return request.upload<TenantImportResultVO>({ url: '/system/tenant/import', data })
}

// 下载导入失败明细 Excel（回传导入接口返回的失败行，服务端统一生成文件）
export const exportImportFailure = (failureRows: NonNullable<TenantImportResultVO['failureRows']>) => {
  return request.download({ url: '/system/tenant/import-failure-export', method: 'POST', data: failureRows })
}

// 提交异步导出任务
export const createExportTask = (params: TenantPageReqVO) => {
  return request.post<TenantExportTaskVO>({ url: '/system/tenant/export-task', data: params })
}

// 查询异步导出任务
export const getExportTask = (id: string) => {
  return request.get<TenantExportTaskVO>({ url: `/system/tenant/export-task/${id}` })
}

// 下载异步导出任务结果
export const downloadExportTask = (id: string) => {
  return request.download({ url: `/system/tenant/export-task/${id}/download` })
}
