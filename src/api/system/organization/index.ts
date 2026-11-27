import request from '@/config/axios'

// 组织管理 API：契约 V1.2（S5 补登任务中心两端点 + 导入失败明细下载，D-ORG-02）
// 接口路径与 contract-organization.yaml 机械对齐，禁止页面内拼接口。

export interface OrganizationVO {
  id: number
  parentId: number
  name: string
  code?: string
  sort?: number
  depth?: number
  status?: number
  leader?: string
  remark?: string
}

export interface OrganizationQueryCondition {
  field: string
  op: string
  value?: any
  value2?: any
}

export interface OrganizationPageReqVO extends PageParam {
  keyword?: string
  /** 左树选中的导航节点：传入后仅返回该节点子树范围数据（右表联动） */
  parentScopeId?: number
  conditions?: OrganizationQueryCondition[]
}

export interface OrganizationImportFailureRow {
  rowNo: number
  reason: string
}

export interface OrganizationImportResultVO {
  successCount: number
  failureRows?: OrganizationImportFailureRow[]
}

export interface OrganizationExportTaskVO {
  id: string
  status: '处理中' | '成功' | '失败'
  fileName: string
  summary: string
  downloadUrl?: string
}

export const getOrganizationPage = (params: OrganizationPageReqVO) => {
  return request.get({ url: '/system/organization/page', params })
}

export const getOrganization = (id: number) => {
  return request.get({ url: '/system/organization/get?id=' + id })
}

export const createOrganization = (data: OrganizationVO) => {
  return request.post({ url: '/system/organization/create', data })
}

export const updateOrganization = (data: OrganizationVO) => {
  return request.put({ url: '/system/organization/update', data })
}

export const deleteOrganization = (id: number) => {
  return request.delete({ url: '/system/organization/delete?id=' + id })
}

export const toggleOrganization = (id: number, status: number) => {
  return request.put({ url: '/system/organization/toggle', params: { id, status } })
}

export const moveOrganization = (id: number, parentId: number) => {
  return request.put({ url: '/system/organization/move', params: { id, parentId } })
}

export const importOrganization = (data: FormData) => {
  return request.upload({ url: '/system/organization/import', data })
}

// 导入失败明细下载（服务端统一用公共 ImportResult 生成文件，禁前端拼格式）
export const exportImportFailure = (failureRows: NonNullable<OrganizationImportResultVO['failureRows']>) => {
  return request.download({ url: '/system/organization/import-failure-export', method: 'POST', data: failureRows })
}

// 提交异步导出任务（任务中心）
export const createOrganizationExportTask = (params: OrganizationPageReqVO) => {
  return request.post<OrganizationExportTaskVO>({ url: '/system/organization/export', data: params })
}

// 查询异步导出任务
export const getOrganizationExportTask = (id: string) => {
  return request.get<OrganizationExportTaskVO>({ url: `/system/organization/export/${id}` })
}

// 下载异步导出任务结果（带提交人归属校验）
export const downloadOrganizationExportTask = (id: string) => {
  return request.download({ url: '/system/organization/export/download', params: { id } })
}
