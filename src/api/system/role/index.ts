import request from '@/config/axios'

export interface RoleVO {
  id: number
  name: string
  code: string
  sort: number
  status: number
  type: number
  dataScope: number
  dataScopeDeptIds: number[]
  createTime: Date
}

// ===== 角色高级搜索结构化条件（op 与后端 QueryConditionVO / TN_QUERY_OPS 对齐） =====
export interface RoleQueryCondition {
  field: string
  op: string
  value?: any
  value2?: any
}

export interface RolePageParams extends PageParam {
  /** 多关键字：角色名称模糊，逗号分隔 */
  keyword?: string
  name?: string
  code?: string
  type?: number
  status?: number
  /** 高级搜索结构化条件，由后端统一翻译为 SQL（QueryConditionResolver） */
  conditions?: RoleQueryCondition[]
}

// 查询角色列表
export const getRolePage = async (params: RolePageParams) => {
  return await request.get({ url: '/system/role/page', params })
}

// 查询角色（精简)列表
export const getSimpleRoleList = async (): Promise<RoleVO[]> => {
  return await request.get({ url: '/system/role/simple-list' })
}

// 查询角色详情
export const getRole = async (id: number) => {
  return await request.get({ url: '/system/role/get?id=' + id })
}

// 新增角色
export const createRole = async (data: RoleVO) => {
  return await request.post({ url: '/system/role/create', data })
}

// 修改角色
export const updateRole = async (data: RoleVO) => {
  return await request.put({ url: '/system/role/update', data })
}

// 删除角色
export const deleteRole = async (id: number) => {
  return await request.delete({ url: '/system/role/delete?id=' + id })
}

// 批量删除角色
export const deleteRoleList = async (ids: number[]) => {
  return await request.delete({ url: '/system/role/delete-list', params: { ids: ids.join(',') } })
}

// 导出角色
export const exportRole = (params: any) => {
  return request.download({
    url: '/system/role/export-excel',
    params
  })
}

// ===== 角色成员批量配置（Q-R04 新增功能；S4 后端落点，追加式不覆盖） =====

// 按角色分页查询已挂用户
export const getRoleUserPage = (params: any) => {
  return request.get({ url: '/system/role/user-page', params })
}

// 批量添加角色成员：对每个用户取现有 roleIds 并集后重设，保留原有角色
export const assignUsersToRole = (data: { roleId: number; userIds: number[] }) => {
  return request.post({ url: '/system/role/assign-users', data })
}

// 移除单个角色成员：只解绑「该用户 ↔ 当前角色」
export const removeRoleUser = (roleId: number, userId: number) => {
  return request.delete({ url: '/system/role/remove-user', params: { roleId, userId } })
}

// 批量移除角色成员：只解绑这些用户与当前角色的绑定，不影响其其他角色
export const removeRoleUsers = (roleId: number, userIds: number[]) => {
  return request.delete({
    url: '/system/role/remove-users',
    params: { roleId, userIds: userIds.join(',') }
  })
}

// ===== 异步导出任务（2026-11-26 前端铁律：导出走任务中心，不沿用原生同步导出） =====

// 提交异步导出任务
export const createExportTask = (params: any) => {
  return request.post({ url: '/system/role/export-task', data: params })
}

// 查询异步导出任务
export const getExportTask = (id: string) => {
  return request.get({ url: `/system/role/export-task/${id}` })
}

// 下载异步导出任务结果
export const downloadExportTask = (id: string) => {
  return request.download({ url: `/system/role/export-task/${id}/download` })
}
