import request from '@/config/axios'

export interface SmsLogVO {
  id: number | null
  channelId: number | null
  channelCode: string
  templateId: number | null
  templateCode: string
  templateType: number | null
  templateContent: string
  templateParams: Map<string, object> | null
  apiTemplateId: string
  mobile: string
  userId: number | null
  userType: number | null
  sendStatus: number | null
  sendTime: Date | null
  apiSendCode: string
  apiSendMsg: string
  apiRequestId: string
  apiSerialNo: string
  receiveStatus: number | null
  receiveTime: Date | null
  apiReceiveCode: string
  apiReceiveMsg: string
  createTime: Date | null
}

// 查询短信日志列表
export interface SmsLogQueryCondition {
  field: string
  op: string
  value?: any
  value2?: any
}

export interface SmsLogPageReqVO extends PageParam {
  /** 多关键字：手机号/模板名称/模板内容，逗号分隔 */
  keyword?: string
  conditions?: SmsLogQueryCondition[]
}

export const getSmsLogPage = (params: SmsLogPageReqVO) => {
  return request.get({ url: '/system/sms-log/page', params })
}

// 导出短信日志
export const exportSmsLog = (params) => {
  return request.download({ url: '/system/sms-log/export-excel', params })
}
