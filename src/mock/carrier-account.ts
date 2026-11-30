// 承运商账号管理页面级 Mock（原型态，一页一文件；S5 毕业 = 删本文件 + registry 对应记录同步删除）
// 数据由契约字段经 generator 机械生成，页面不手写数据结构（CODING §五）
// 角色下拉数据源也在本文件（PRD：原型态用 mock 的简单角色列表，S5 起接真实精简接口）——
// 注意：VITE_MOCK_CARRIER_ACCOUNT=true 时 /system/role/simple-list 一并被拦截，仅供原型走查。
import { generateRecord } from './generator'
import type { MockRoute } from './adapter-core'

const fields = [
  { name: 'username', label: '账号', type: 'text', required: true, in_form: true },
  { name: 'nickname', label: '姓名', type: 'text', required: true, in_form: true },
  { name: 'mobile', label: '手机号', type: 'text', required: true, in_form: true },
  { name: 'carrier_name', label: '承运商名称', type: 'text', required: true, in_form: true },
  { name: 'role_ids', label: '角色', type: 'multi-select', required: true, in_form: true },
  { name: 'expire_time', label: '到期日', type: 'date', required: false, in_form: true },
  { name: 'status', label: '状态', type: 'select', required: true, in_form: true }
]

// 承运商名称演示池（PRD §7 人话卡：顺达物流/佳信快运…循环取用）
const carrierNames = ['顺达物流', '佳信快运', '中通供应链', '安捷货运', '恒路物流', '极兔速运', '德邦快递', '百世快运']
const nicknames = ['张伟', '李娜', '王芳', '刘强', '陈静', '赵磊', '孙敏', '周杰']
const rolePool = [
  [1],
  [1, 2],
  [2, 3],
  [3],
  [1, 3],
  [2],
  [1, 2, 3],
  [2, 3]
]
// 到期日：单数为空（长期有效）；双数取 generateRecord 生成的日期并按种子变化月份
const expireOf = (seed: number, generated: string) =>
  seed % 2 === 1 ? '' : `${generated.slice(0, 5)}${String((seed % 8) + 1).padStart(2, '0')}-15`

// 角色简单列表（承运商外部角色演示数据，字段对齐 RoleVO 精简口径）
const roleSimpleRows = [
  { id: 1, name: '承运商查看', code: 'carrier-view', status: 0 },
  { id: 2, name: '承运商对账', code: 'carrier-bill', status: 0 },
  { id: 3, name: '承运商调度', code: 'carrier-dispatch', status: 0 }
]

const buildRows = (count: number): any[] =>
  Array.from({ length: count }, (_, i) => {
    const seed = i + 1
    const base = generateRecord(fields, seed)
    return {
      id: seed,
      username: `carrier${String(seed).padStart(2, '0')}`,
      nickname: nicknames[i % nicknames.length],
      mobile: `138${String(80000000 + seed).slice(-8)}`,
      carrierName: carrierNames[i % carrierNames.length],
      roleIds: rolePool[i % rolePool.length],
      expireTime: expireOf(seed, base.expire_time),
      status: seed % 5 === 0 ? 1 : 0,
      lockStatus: seed === 4 ? 1 : 0,
      accountType: 2,
      createTime: `2026-11-${String((seed % 27) + 1).padStart(2, '0')} 09:00:00`,
      creator: '管理员'
    }
  })

let rows = buildRows(12)

const matchKeyword = (row: any, keyword?: string | null) => {
  if (!keyword) return true
  const words = String(keyword)
    .split(/[,，]/)
    .map((w) => w.trim())
    .filter(Boolean)
  if (!words.length) return true
  const haystack = [row.username, row.nickname, row.mobile, row.carrierName].join(' ')
  return words.some((w) => haystack.includes(w))
}

// 高级条件求值：op 协议值与 TnQueryDrawer TN_QUERY_OPS 一一对应；role_ids 为数组字段
const cellText = (v: any) => (v === undefined || v === null ? '' : Array.isArray(v) ? v.join(',') : String(v))
const matchCond = (row: any, cond: any): boolean => {
  const raw = row[cond.field]
  const value = cond.value
  const value2 = cond.value2
  switch (cond.op) {
    case 'eq':
      return Array.isArray(raw) ? raw.map(String).includes(String(value)) : cellText(raw) === cellText(value)
    case 'ne':
      return Array.isArray(raw) ? !raw.map(String).includes(String(value)) : cellText(raw) !== cellText(value)
    case 'like':
      return cellText(raw).includes(cellText(value))
    case 'notLike':
      return !cellText(raw).includes(cellText(value))
    case 'startsWith':
      return cellText(raw).startsWith(cellText(value))
    case 'endsWith':
      return cellText(raw).endsWith(cellText(value))
    case 'gt':
      return cellText(raw) > cellText(value)
    case 'gte':
      return cellText(raw) >= cellText(value)
    case 'lt':
      return cellText(raw) < cellText(value)
    case 'lte':
      return cellText(raw) <= cellText(value)
    case 'between':
      return cellText(raw) >= cellText(value) && cellText(raw) <= cellText(value2)
    case 'in':
      return [].concat(value || []).map(String).includes(cellText(raw))
    case 'notIn':
      return ![].concat(value || []).map(String).includes(cellText(raw))
    case 'isNull':
      return cellText(raw) === '' || raw === undefined || raw === null
    case 'isNotNull':
      return cellText(raw) !== ''
    default:
      return true
  }
}

// 条件参数兼容两种序列化：JSON 字符串（conditions=...）与 axios 默认的 conditions[0][field]=...
const parseConditions = (query: URLSearchParams): any[] => {
  const json = query.get('conditions')
  if (json) {
    try {
      const parsed = JSON.parse(json)
      if (Array.isArray(parsed)) return parsed
    } catch {
      // 非 JSON 形态走下面的下标解析
    }
  }
  const conds: Record<number, any> = {}
  for (const [key, val] of query.entries()) {
    const m = key.match(/^conditions\[(\d+)\]\[(\w+)\]$/)
    if (!m) continue
    const idx = Number(m[1])
    conds[idx] = { ...(conds[idx] || {}), [m[2]]: val }
  }
  return Object.keys(conds)
    .sort((a, b) => Number(a) - Number(b))
    .map((k) => conds[k])
}

const filterRows = (query: URLSearchParams) => {
  const conditions = parseConditions(query)
  return rows.filter(
    (row) => matchKeyword(row, query.get('keyword')) && conditions.every((cond) => matchCond(row, cond))
  )
}

const pageOf = (query: URLSearchParams) => {
  const pageNo = Number(query.get('pageNo') || 1)
  const pageSize = Number(query.get('pageSize') || 10)
  const filtered = filterRows(query)
  return {
    list: filtered.slice((pageNo - 1) * pageSize, pageNo * pageSize),
    total: filtered.length
  }
}

const findIndex = (id: any) => rows.findIndex((row) => Number(row.id) === Number(id))

// 导出任务演示用固定任务号：mock 创建路由恒返回该 id，查询/下载按具体路径登记（见下方注释）
const EXPORT_TASK_ID = 'carrier-account-export-1'
const exportTaskOf = () => ({
  code: 0,
  data: { id: EXPORT_TASK_ID, status: '成功', fileName: '承运商账号.xlsx', summary: `共 ${rows.length} 条` },
  msg: ''
})

export const carrierAccountMockRoutes: MockRoute[] = [
  {
    id: 'carrier-account.roleSimpleList',
    method: 'GET',
    path: '/system/role/simple-list',
    handle: () => ({ code: 0, data: roleSimpleRows, msg: '' })
  },
  {
    id: 'carrier-account.page',
    method: 'GET',
    path: '/system/carrier-account/page',
    handle: (ctx) => ({ code: 0, data: pageOf(ctx.query), msg: '' })
  },
  {
    id: 'carrier-account.get',
    method: 'GET',
    path: '/system/carrier-account/get',
    handle: (ctx) => {
      const index = findIndex(ctx.query.get('id'))
      return { code: 0, data: index >= 0 ? rows[index] : null, msg: '' }
    }
  },
  {
    id: 'carrier-account.create',
    method: 'POST',
    path: '/system/carrier-account/create',
    handle: (ctx) => {
      const nextId = rows.reduce((max, row) => Math.max(max, Number(row.id)), 0) + 1
      rows = [
        {
          ...ctx.body,
          id: nextId,
          accountType: Number(ctx.body?.accountType ?? 2),
          roleIds: ctx.body?.roleIds || [],
          status: Number(ctx.body?.status ?? 0),
          lockStatus: 0,
          createTime: '2026-11-27 09:00:00',
          creator: '管理员'
        },
        ...rows
      ]
      return { code: 0, data: nextId, msg: '' }
    }
  },
  {
    id: 'carrier-account.update',
    method: 'PUT',
    path: '/system/carrier-account/update',
    handle: (ctx) => {
      const index = findIndex(ctx.body?.id)
      if (index >= 0) rows[index] = { ...rows[index], ...ctx.body }
      return { code: 0, data: true, msg: '' }
    }
  },
  {
    id: 'carrier-account.delete',
    method: 'DELETE',
    path: '/system/carrier-account/delete',
    handle: (ctx) => {
      const index = findIndex(ctx.query.get('id'))
      if (index >= 0) rows.splice(index, 1)
      return { code: 0, data: true, msg: '' }
    }
  },
  {
    id: 'carrier-account.deleteList',
    method: 'DELETE',
    path: '/system/carrier-account/delete-list',
    handle: (ctx) => {
      const ids = String(ctx.query.get('ids') || '')
        .split(',')
        .map((v) => Number(v))
        .filter((v) => !Number.isNaN(v))
      rows = rows.filter((row) => !ids.includes(Number(row.id)))
      return { code: 0, data: true, msg: '' }
    }
  },
  {
    id: 'carrier-account.updateStatus',
    method: 'PUT',
    path: '/system/carrier-account/update-status',
    handle: (ctx) => {
      const index = findIndex(ctx.body?.id)
      if (index >= 0) rows[index] = { ...rows[index], status: Number(ctx.body?.status ?? 0) }
      return { code: 0, data: true, msg: '' }
    }
  },
  {
    id: 'carrier-account.resetPassword',
    method: 'PUT',
    path: '/system/carrier-account/reset-password',
    handle: (ctx) => {
      // 初始密码沿用全局配置（DEC-015）：mock 只应答成功，不明文回传密码
      void findIndex(ctx.query.get('id') || ctx.body?.id)
      return { code: 0, data: true, msg: '' }
    }
  },
  {
    id: 'carrier-account.exportTask.create',
    method: 'POST',
    path: '/system/carrier-account/export-task',
    handle: () => exportTaskOf()
  },
  // 契约 exportTaskGet=/system/carrier-account/export-task/{id}：mock 用 :id 占位（对齐 post.ts 范式）
  {
    id: 'carrier-account.exportTask.get',
    method: 'GET',
    path: '/system/carrier-account/export-task/:id',
    handle: () => exportTaskOf()
  },
  // 适配器为精确路径匹配：useExportTask 轮询按创建时返回的固定任务号请求，此路由保证原型态可达
  {
    id: 'carrier-account.exportTask.get.fixed',
    method: 'GET',
    path: `/system/carrier-account/export-task/${EXPORT_TASK_ID}`,
    handle: () => exportTaskOf()
  },
  // 契约 exportTaskDownload=/system/carrier-account/export-task/{id}/download
  {
    id: 'carrier-account.exportTask.download',
    method: 'GET',
    path: '/system/carrier-account/export-task/:id/download',
    handle: () => ({ code: 0, data: true, msg: '' })
  },
  {
    id: 'carrier-account.exportTask.download.fixed',
    method: 'GET',
    path: `/system/carrier-account/export-task/${EXPORT_TASK_ID}/download`,
    handle: () => ({ code: 0, data: true, msg: '' })
  }
]
