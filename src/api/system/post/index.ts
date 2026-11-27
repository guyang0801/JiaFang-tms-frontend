import request from '@/config/axios'

export interface PostVO {
  id?: number
  name: string
  code: string
  sort: number
  status: number
  remark: string
  createTime?: Date | string
}

export interface PostQueryCondition {
  field: string
  op: string
  value?: any
  value2?: any
}

export interface PostPageReqVO extends PageParam {
  /** 多关键字：岗位名称/编码，逗号分隔 */
  keyword?: string
  name?: string
  code?: string
  status?: number
  /** 高级搜索结构化条件，由后端统一翻译为 SQL */
  conditions?: PostQueryCondition[]
}

export interface PostExportTaskVO {
  id: string
  status: '处理中' | '成功' | '失败'
  fileName: string
  summary: string
  downloadUrl?: string
}

// 查询岗位列表
export const getPostPage = async (params: PostPageReqVO) => {
  return await request.get({ url: '/system/post/page', params })
}

// 获取岗位精简信息列表
export const getSimplePostList = async (): Promise<PostVO[]> => {
  return await request.get({ url: '/system/post/simple-list' })
}

// 查询岗位详情
export const getPost = async (id: number) => {
  return await request.get({ url: '/system/post/get?id=' + id })
}

// 新增岗位
export const createPost = async (data: PostVO) => {
  return await request.post({ url: '/system/post/create', data })
}

// 修改岗位
export const updatePost = async (data: PostVO) => {
  return await request.put({ url: '/system/post/update', data })
}

// 删除岗位
export const deletePost = async (id: number) => {
  return await request.delete({ url: '/system/post/delete?id=' + id })
}

// 批量删除岗位
export const deletePostList = async (ids: number[]) => {
  return await request.delete({ url: '/system/post/delete-list', params: { ids: ids.join(',') } })
}

// 导出岗位（同步接口保留，页面统一走任务中心异步导出）
export const exportPost = async (params: any) => {
  return await request.download({ url: '/system/post/export-excel', params })
}

// 提交异步导出任务
export const createExportTask = async (params: PostPageReqVO) => {
  return await request.post<PostExportTaskVO>({ url: '/system/post/export-task', data: params })
}

// 查询异步导出任务
export const getExportTask = async (id: string) => {
  return await request.get<PostExportTaskVO>({ url: `/system/post/export-task/${id}` })
}

// 下载异步导出任务结果
export const downloadExportTask = async (id: string) => {
  return await request.download({ url: `/system/post/export-task/${id}/download` })
}
