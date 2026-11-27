import request from '@/config/axios'
import qs from 'qs'

export interface NotifyMessageVO {
  id: number
  userId: number
  userType: number
  templateId: number
  templateCode: string
  templateNickname: string
  templateContent: string
  templateType: number
  templateParams: string
  readStatus: boolean
  readTime: Date
  createTime: Date
}

// 查询站内信消息列表
export const getNotifyMessagePage = async (params: MessagePageReqVO) => {
  return await request.get({ url: '/system/notify-message/page', params })
}

// 获得我的站内信分页
export const getMyNotifyMessagePage = async (params: MessagePageReqVO) => {
  return await request.get({ url: '/system/notify-message/my-page', params })
}

// 批量标记已读
export const updateNotifyMessageRead = async (ids) => {
  return await request.put({
    url: '/system/notify-message/update-read?' + qs.stringify({ ids: ids }, { indices: false })
  })
}

// 标记所有站内信为已读
export const updateAllNotifyMessageRead = async () => {
  return await request.put({ url: '/system/notify-message/update-all-read' })
}

// 获取当前用户的最新站内信列表
export const getUnreadNotifyMessageList = async () => {
  return await request.get({ url: '/system/notify-message/get-unread-list' })
}

// 获得当前用户的未读站内信数量
export const getUnreadNotifyMessageCount = async () => {
  return await request.get({ url: '/system/notify-message/get-unread-count' })
}

/* ---------- 消息中心本期补点（DEC-MSG-003 重发 / 导出任务，PRD V1.1） ---------- */

export interface MessageQueryCondition {
  field: string
  op: string
  value?: any
  value2?: any
}

export interface MessagePageReqVO extends PageParam {
  /** 多关键字：模板编码/消息内容/用户编号，逗号分隔 */
  keyword?: string
  conditions?: MessageQueryCondition[]
}

export interface MessageExportTaskVO {
  id: string
  status: '处理中' | '成功' | '失败'
  fileName: string
  summary: string
  downloadUrl?: string
}

// 删除站内信（管理侧记录，带管理权限标识）
export const deleteNotifyMessage = async (id: number) => {
  return await request.delete({ url: '/system/notify-message/delete?id=' + id })
}

// 我的站内信删除（本人+已读硬校验；S5 补点 my-delete，普通用户权限可达）
export const myNotifyMessageDelete = async (id: number) => {
  return await request.delete({ url: '/system/notify-message/my-delete?id=' + id })
}

// 重发消息（按记录快照重新发送，生成新记录、原记录不动）
export const resendNotifyMessage = async (id: number) => {
  return await request.post({ url: '/system/notify-message/resend', data: { id } })
}

// 提交消息记录异步导出任务（走任务中心，禁前端同步导出）
export const createMessageExportTask = async (data: MessagePageReqVO) => {
  return await request.post<MessageExportTaskVO>({ url: '/system/notify-message/export-task', data })
}

// 查询异步导出任务
export const getMessageExportTask = async (id: string) => {
  return await request.get<MessageExportTaskVO>({ url: `/system/notify-message/export-task/${id}` })
}

// 下载异步导出任务结果
export const downloadMessageExportTask = async (id: string) => {
  return await request.download({ url: `/system/notify-message/export-task/${id}/download` })
}
