import request from '@/config/axios'

// 承运商账号（system_users 中 account_type=2 的外部账号）· 本菜单专用 API
// 口径来源：产品需求-承运商账号管理 V1.0（DEC-CA-001/002/003；继承 DEC-014/015）
export interface CarrierAccountVO {
  id: number
  username: string
  nickname: string
  mobile: string
  carrierName: string
  roleIds: number[]
  expireTime?: string
  status: number
  lockStatus?: number
  createTime?: string
  creator?: string
}

// 查询承运商账号列表（列表恒定过滤 account_type=2，由后端查询条件固定）
export const getCarrierAccountPage = (params: PageParam) => {
  return request.get({ url: '/system/carrier-account/page', params })
}

// 查询承运商账号详情
export const getCarrierAccount = (id: number) => {
  return request.get({ url: '/system/carrier-account/get?id=' + id })
}

// 新增承运商账号（固定挂当前租户根组织；初始密码沿用全局配置 DEC-015）
export const createCarrierAccount = (data: CarrierAccountVO) => {
  return request.post({ url: '/system/carrier-account/create', data })
}

// 修改承运商账号（编辑时账号只读）
export const updateCarrierAccount = (data: CarrierAccountVO) => {
  return request.put({ url: '/system/carrier-account/update', data })
}

// 删除承运商账号
export const deleteCarrierAccount = (id: number) => {
  return request.delete({ url: '/system/carrier-account/delete?id=' + id })
}

// 批量删除承运商账号
export const deleteCarrierAccountList = (ids: number[]) => {
  return request.delete({ url: '/system/carrier-account/delete-list', params: { ids: ids.join(',') } })
}

// 承运商账号启停（停用即时生效，二次确认后调用）
export const updateCarrierAccountStatus = (id: number, status: number) => {
  return request.put({ url: '/system/carrier-account/update-status', data: { id, status } })
}

// 管理员重置承运商账号密码为全局初始密码（服务端读初始密码配置，明文不出后端 DEC-015）
export const resetCarrierAccountPassword = (id: number) => {
  return request.put({ url: '/system/carrier-account/reset-password', params: { id } })
}

// 提交异步导出任务（导出走任务中心铁律，禁前端同步导出）
export const createExportTask = async (params: any) => {
  return await request.post<any>({ url: '/system/carrier-account/export-task', data: params })
}

// 查询异步导出任务
export const getExportTask = async (id: string) => {
  return await request.get<any>({ url: `/system/carrier-account/export-task/${id}` })
}

// 下载异步导出任务结果
export const downloadExportTask = async (id: string) => {
  return await request.download({ url: `/system/carrier-account/export-task/${id}/download` })
}
