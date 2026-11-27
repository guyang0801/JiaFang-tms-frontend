import request from '@/config/axios'

// 企业信息管理 · 甲方主体档案（全局数据不分租户，DEC-CI-002；编码唯一建后不可改，DEC-CI-003）
export interface CompanyInfoVO {
  id?: number
  name: string
  code: string
  shortName?: string
  creditCode?: string
  legalPerson?: string
  areaId?: number
  address?: string
  contactName?: string
  contactPhone?: string
  contactEmail?: string
  logoUrl?: string
  licenseUrl?: string
  introduction?: string
  remark?: string
  updateTime?: Date | string
  updaterName?: string
}

export interface CompanyInfoPageReqVO extends PageParam {
  /** 多关键字：企业名称/编码，逗号分隔 */
  keyword?: string
  /** 高级搜索条件（DEC-CI-006）：文本=like/eq，时间=gte/lte/between */
  conditions?: { field: string; op: string; value?: any; value2?: any }[]
}

// 查询企业档案分页
export const getCompanyInfoPage = async (params: CompanyInfoPageReqVO) => {
  return await request.get({ url: '/system/company-info/page', params })
}

// 查询企业档案详情
export const getCompanyInfo = async (id: number) => {
  return await request.get({ url: '/system/company-info/get?id=' + id })
}

// 新增企业档案
export const createCompanyInfo = async (data: CompanyInfoVO) => {
  return await request.post({ url: '/system/company-info/create', data })
}

// 修改企业档案（编码不可改，后端忽略 code 变更）
export const updateCompanyInfo = async (data: CompanyInfoVO) => {
  return await request.put({ url: '/system/company-info/update', data })
}

// 删除企业档案
export const deleteCompanyInfo = async (id: number) => {
  return await request.delete({ url: '/system/company-info/delete?id=' + id })
}

// 批量删除企业档案
export const deleteCompanyInfoList = async (ids: number[]) => {
  return await request.delete({ url: '/system/company-info/delete-list', params: { ids: ids.join(',') } })
}
