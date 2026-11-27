import request from '@/config/axios'

export interface MailLogVO {
  id: number
  userId: number
  userType: number
  toMails: string[]
  ccMails?: string[]
  bccMails?: string[]
  accountId: number
  fromMail: string
  templateId: number
  templateCode: string
  templateNickname: string
  templateTitle: string
  templateContent: string
  templateParams: string
  sendStatus: number
  createTime: Date
  sendTime: Date
  sendMessageId: string
  sendException: string
}

// 查询邮件日志列表
export interface MailLogQueryCondition {
  field: string
  op: string
  value?: any
  value2?: any
}

export interface MailLogPageReqVO extends PageParam {
  /** 多关键字：收件邮箱/模板标题，逗号分隔 */
  keyword?: string
  conditions?: MailLogQueryCondition[]
}

export const getMailLogPage = async (params: MailLogPageReqVO) => {
  return await request.get({ url: '/system/mail-log/page', params })
}

// 查询邮件日志详情
export const getMailLog = async (id: number) => {
  return await request.get({ url: '/system/mail-log/get?id=' + id })
}
