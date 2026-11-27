// 字典管理 API（原型态）：复用芋道原生 /system/dict-type 与 /system/dict-data 端点（DEC-DICT-001），
// 新增页面级导出任务三件套（/system/dict/export-task*，走 useExportTask 任务中心，DEC-DICT-006）
import request from '@/config/axios'

export interface DictTypeVO {
  id?: number
  name: string
  type: string
  status: number
  remark: string
  createTime?: Date | string
  creatorName?: string
  preset?: boolean
}

export interface DictDataVO {
  id?: number
  sort: number
  label: string
  value: string
  dictType: string
  status: number
  colorType?: string
  remark: string
  createTime?: Date | string
  creatorName?: string
  preset?: boolean
}

export interface DictQueryCondition {
  field: string
  op: string
  value?: any
  value2?: any
}

export interface DictTypePageReqVO extends PageParam {
  /** 多关键字：字典名称/类型编码，逗号分隔 */
  keyword?: string
  name?: string
  type?: string
  status?: number
  createTime?: string[]
  /** 高级搜索结构化条件，由后端统一翻译为 SQL */
  conditions?: DictQueryCondition[]
}

export interface DictDataPageReqVO extends PageParam {
  /** 由左栏选中类型联动带出（DEC-DICT-005） */
  dictType: string
  label?: string
  status?: number
}

export interface DictExportTaskVO {
  id: string
  status: '处理中' | '成功' | '失败'
  fileName: string
  summary: string
  downloadUrl?: string
}

/* ==================== 字典类型 ==================== */

// 查询字典类型分页
export const getDictTypePage = async (params: DictTypePageReqVO) => {
  return await request.get({ url: '/system/dict-type/page', params })
}

// 查询字典类型详情
export const getDictType = async (id: number) => {
  return await request.get({ url: '/system/dict-type/get?id=' + id })
}

// 获得全部字典类型精简列表（业务下拉用）
export const getSimpleDictTypeList = async (): Promise<DictTypeVO[]> => {
  return await request.get({ url: '/system/dict-type/simple-list' })
}

// 新增字典类型
export const createDictType = async (data: DictTypeVO) => {
  return await request.post({ url: '/system/dict-type/create', data })
}

// 修改字典类型（type 编辑态锁定，前端只读）
export const updateDictType = async (data: DictTypeVO) => {
  return await request.put({ url: '/system/dict-type/update', data })
}

// 删除字典类型（类型下存在字典数据时后端拒绝）
export const deleteDictType = async (id: number) => {
  return await request.delete({ url: '/system/dict-type/delete?id=' + id })
}

/* ==================== 字典数据 ==================== */

// 查询字典数据分页（按 dictType 过滤）
export const getDictDataPage = async (params: DictDataPageReqVO) => {
  return await request.get({ url: '/system/dict-data/page', params })
}

// 查询字典数据详情
export const getDictData = async (id: number) => {
  return await request.get({ url: '/system/dict-data/get?id=' + id })
}

// 新增字典数据
export const createDictData = async (data: DictDataVO) => {
  return await request.post({ url: '/system/dict-data/create', data })
}

// 修改字典数据（预置字典 value 锁定，前端只读）
export const updateDictData = async (data: DictDataVO) => {
  return await request.put({ url: '/system/dict-data/update', data })
}

// 删除字典数据（预置字典拒绝删除，只允许停用）
export const deleteDictData = async (id: number) => {
  return await request.delete({ url: '/system/dict-data/delete?id=' + id })
}

/* ==================== 异步导出任务（任务中心，DEC-DICT-006） ==================== */

// 提交异步导出任务
export const createExportTask = async (params: DictTypePageReqVO) => {
  return await request.post<DictExportTaskVO>({ url: '/system/dict/export-task', data: params })
}

// 查询异步导出任务
export const getExportTask = async (id: string) => {
  return await request.get<DictExportTaskVO>({ url: `/system/dict/export-task/${id}` })
}

// 下载异步导出任务结果
export const downloadExportTask = async (id: string) => {
  return await request.download({ url: `/system/dict/export-task/${id}/download` })
}
