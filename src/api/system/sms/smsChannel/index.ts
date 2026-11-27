import request from '@/config/axios'

export interface SmsChannelVO {
  id: number
  code: string
  status: number
  signature: string
  remark: string
  apiKey: string
  apiSecret: string
  callbackUrl: string
  createTime: Date
}

// 查询短信渠道列表
export interface SmsChannelQueryCondition {
  field: string
  op: string
  value?: any
  value2?: any
}

export interface SmsChannelPageReqVO extends PageParam {
  /** 多关键字：短信签名，逗号分隔 */
  keyword?: string
  conditions?: SmsChannelQueryCondition[]
}

export const getSmsChannelPage = (params: SmsChannelPageReqVO) => {
  return request.get({ url: '/system/sms-channel/page', params })
}

// 获得短信渠道精简列表
export function getSimpleSmsChannelList() {
  return request.get({ url: '/system/sms-channel/simple-list' })
}

// 查询短信渠道详情
export const getSmsChannel = (id: number) => {
  return request.get({ url: '/system/sms-channel/get?id=' + id })
}

// 新增短信渠道
export const createSmsChannel = (data: SmsChannelVO) => {
  return request.post({ url: '/system/sms-channel/create', data })
}

// 修改短信渠道
export const updateSmsChannel = (data: SmsChannelVO) => {
  return request.put({ url: '/system/sms-channel/update', data })
}

// 删除短信渠道
export const deleteSmsChannel = (id: number) => {
  return request.delete({ url: '/system/sms-channel/delete?id=' + id })
}

// 批量删除短信渠道
export const deleteSmsChannelList = (ids: number[]) => {
  return request.delete({ url: '/system/sms-channel/delete-list', params: { ids: ids.join(',') } })
}
