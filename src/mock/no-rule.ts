// 单据编号规则页面级 Mock（原型态，一页一文件；S5 毕业 = 删本文件 + registry 对应记录同步删除）
// 数据由契约字段经 generator 机械生成，页面不手写数据结构（CODING §五）
// 预置 5 类单据规则（DEC-NR-003）+ 2 条"已新增"示例；编号示例：JH-DD-20261127-0001
import { generateRecord } from './generator'
import type { MockRoute } from './adapter-core'

const fields = [
  { name: 'code', label: '单据类型编码', type: 'text', required: true, in_form: true },
  { name: 'name', label: '单据类型名称', type: 'text', required: true, in_form: true },
  { name: 'remark', label: '备注', type: 'text', required: false, in_form: true }
]

const buildRow = (seed: number, over: Record<string, any>) => {
  const base = generateRecord(fields, seed)
  return {
    id: seed,
    code: base.code,
    name: base.name,
    ruleType: 'BILL',
    includeCompany: 1,
    prefix: 'DD',
    dateFormat: 'yyyyMMdd',
    separator: 'none',
    serialDigits: 4,
    serialNext: 1,
    status: 0,
    createTime: '2026-11-27 09:00:00',
    remark: base.remark,
    creatorName: '管理员',
    ...over
  }
}

const rows = [
  buildRow(1, { code: 'TMS_ORDER', name: '订单编号规则', prefix: 'DD', serialNext: 128 }),
  buildRow(2, { code: 'TMS_WAYBILL', name: '运单编号规则', prefix: 'YD', serialNext: 96, creatorName: '管理员01' }),
  buildRow(3, {
    code: 'TMS_RECON',
    name: '成本对账单编号规则',
    prefix: 'DZ',
    dateFormat: 'yyyyMM',
    separator: '-',
    serialNext: 12,
    creatorName: '管理员01'
  }),
  buildRow(4, { code: 'TMS_INVOICE', name: '进项票编号规则', prefix: 'JP', dateFormat: 'yyyy', serialNext: 3 }),
  buildRow(5, { code: 'TMS_PAYMENT', name: '支付提报编号规则', prefix: 'ZF', serialNext: 7, status: 1, creatorName: '管理员02' }),
  buildRow(6, { code: 'TMS_PICKUP', name: '提货单编号规则', prefix: 'TH', includeCompany: 0, serialNext: 2, creatorName: '管理员02' }),
  buildRow(7, { code: 'TMS_AFTER_SALE', name: '售后单编号规则', prefix: 'SH', serialNext: 1, remark: '售后模块预留' })
]

const padDigits = (n: number, digits: number) => String(n).padStart(digits, '0')

const composeNo = (rule: any, serial: number, companyCode = 'JH') => {
  const today = new Date()
  const y = String(today.getFullYear())
  const m = padDigits(today.getMonth() + 1, 2)
  const d = padDigits(today.getDate(), 2)
  const dateSeg =
    rule.dateFormat === 'yyyyMMdd' ? `${y}${m}${d}` : rule.dateFormat === 'yyyyMM' ? `${y}${m}` : y
  const segs: string[] = []
  if (Number(rule.includeCompany) === 1) segs.push(companyCode)
  segs.push(rule.prefix, dateSeg, padDigits(serial, Number(rule.serialDigits) || 4))
  const sep = rule.separator === '-' ? '-' : ''
  return segs.join(sep)
}

const matchKeyword = (row: any, keyword?: string | null) => {
  if (!keyword) return true
  const words = String(keyword)
    .split(/[,，]/)
    .map((w) => w.trim())
    .filter(Boolean)
  if (!words.length) return true
  const haystack = [row.name, row.code].join(' ')
  return words.some((w) => haystack.includes(w))
}

const filterRows = (query: URLSearchParams) => {
  const name = query.get('name') || ''
  const prefix = query.get('prefix') || ''
  const status = query.get('status')
  return rows.filter(
    (row) =>
      matchKeyword(row, query.get('keyword')) &&
      (!name || String(row.name).includes(name)) &&
      (!prefix || String(row.prefix).includes(prefix)) &&
      (status === null || status === '' || Number(row.status) === Number(status))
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

export const noRuleMockRoutes: MockRoute[] = [
  {
    id: 'no-rule.page',
    method: 'GET',
    path: '/system/no-rule/page',
    handle: (ctx) => ({ code: 0, data: pageOf(ctx.query), msg: '' })
  },
  {
    id: 'no-rule.get',
    method: 'GET',
    path: '/system/no-rule/get',
    handle: (ctx) => {
      const index = findIndex(ctx.query.get('id'))
      return { code: 0, data: index >= 0 ? rows[index] : null, msg: '' }
    }
  },
  {
    id: 'no-rule.create',
    method: 'POST',
    path: '/system/no-rule/create',
    handle: (ctx) => {
      const nextId = rows.reduce((max, row) => Math.max(max, Number(row.id)), 0) + 1
      rows.unshift({
        ...ctx.body,
        id: nextId,
        ruleType: 'BILL',
        serialDigits: Number(ctx.body?.serialDigits ?? 4),
        includeCompany: Number(ctx.body?.includeCompany ?? 1),
        status: Number(ctx.body?.status ?? 0),
        serialNext: 1,
        createTime: '2026-11-27 09:00:00'
      })
      return { code: 0, data: nextId, msg: '' }
    }
  },
  {
    id: 'no-rule.update',
    method: 'PUT',
    path: '/system/no-rule/update',
    handle: (ctx) => {
      const index = findIndex(ctx.body?.id)
      if (index >= 0) rows[index] = { ...rows[index], ...ctx.body }
      return { code: 0, data: true, msg: '' }
    }
  },
  {
    id: 'no-rule.preview',
    method: 'POST',
    path: '/system/no-rule/preview',
    handle: (ctx) => {
      const body = ctx.body || {}
      const rule = { ...body, includeCompany: Number(body.includeCompany ?? 1) }
      return { code: 0, data: { preview: composeNo(rule, 1) }, msg: '' }
    }
  },
  {
    id: 'no-rule.exportTask.create',
    method: 'POST',
    path: '/system/no-rule/export-task',
    handle: () => ({
      code: 0,
      data: { id: 'no-rule-export-1', status: '成功', fileName: '单据编号规则.xlsx', summary: `共 ${rows.length} 条` },
      msg: ''
    })
  },
  {
    id: 'no-rule.exportTask.get',
    method: 'GET',
    path: '/system/no-rule/export-task/:id',
    handle: () => ({
      code: 0,
      data: { id: 'no-rule-export-1', status: '成功', fileName: '单据编号规则.xlsx', summary: `共 ${rows.length} 条` },
      msg: ''
    })
  },
  {
    id: 'no-rule.exportTask.download',
    method: 'GET',
    path: '/system/no-rule/export-task/:id/download',
    handle: () => ({ code: 0, data: true, msg: '' })
  }
]
