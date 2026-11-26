// 租户管理页面级 Mock（原型态，一页一文件；S5 毕业 = 删本文件 + registry 对应记录同步删除）
// 数据由契约字段经 generator 机械生成，页面不手写数据结构（CODING §五）
import { generateRecord } from './generator'
import type { MockRoute } from './adapter-core'

const fields = [
  { name: 'code', label: '租户编码', type: 'text', required: true, in_form: true },
  { name: 'name', label: '租户名称', type: 'text', required: true, in_form: true },
  { name: 'contactName', label: '联系人', type: 'text', required: true, in_form: true },
  { name: 'contactMobile', label: '联系手机', type: 'text', required: true, in_form: true },
  { name: 'remark', label: '备注', type: 'text', required: false, in_form: true }
]

const buildRows = (count: number): any[] =>
  Array.from({ length: count }, (_, i) => {
    const seed = i + 1
    const base = generateRecord(fields, seed)
    return {
      id: seed,
      code: `JH-TJ-${String(seed).padStart(3, '0')}`,
      name: seed === 1 ? '集团总部（平台租户）' : base.name,
      contactName: base.contactName,
      contactMobile: `138${String(seed).padStart(8, '0')}`,
      packageId: seed === 1 ? 2 : 1,
      accountCount: seed === 1 ? 100 : 500,
      expireTime: '2099-12-31',
      status: seed === 1 ? 1 : seed % 3 === 1 ? 1 : seed % 3 === 2 ? 0 : 2,
      createTime: '2026-11-26 09:00:00',
      remark: base.remark
    }
  })

let rows = buildRows(13)

const matchKeyword = (row: any, keyword?: string | null) => {
  if (!keyword) return true
  const words = String(keyword)
    .split(/[,，]/)
    .map((w) => w.trim())
    .filter(Boolean)
  if (!words.length) return true
  const haystack = [row.code, row.name, row.contactName, row.contactMobile].join(' ')
  return words.some((w) => haystack.includes(w))
}

const filterRows = (query: URLSearchParams) => {
  const code = query.get('code') || ''
  const name = query.get('name') || ''
  const contactName = query.get('contactName') || ''
  const contactMobile = query.get('contactMobile') || ''
  const packageId = query.get('packageId')
  const status = query.get('status')
  return rows.filter(
    (row) =>
      matchKeyword(row, query.get('keyword')) &&
      (!code || String(row.code).includes(code)) &&
      (!name || String(row.name).includes(name)) &&
      (!contactName || String(row.contactName).includes(contactName)) &&
      (!contactMobile || String(row.contactMobile).includes(contactMobile)) &&
      (packageId === null || packageId === '' || Number(row.packageId) === Number(packageId)) &&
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

export const tenantMockRoutes: MockRoute[] = [
  {
    id: 'tenant.page',
    method: 'GET',
    path: '/system/tenant/page',
    handle: (ctx) => ({ code: 0, data: pageOf(ctx.query), msg: '' })
  },
  {
    id: 'tenant.get',
    method: 'GET',
    path: '/system/tenant/get',
    handle: (ctx) => {
      const index = findIndex(ctx.query.get('id'))
      return { code: 0, data: index >= 0 ? rows[index] : null, msg: '' }
    }
  },
  {
    id: 'tenant.create',
    method: 'POST',
    path: '/system/tenant/create',
    handle: (ctx) => {
      const nextId = rows.reduce((max, row) => Math.max(max, Number(row.id)), 0) + 1
      rows = [
        {
          ...ctx.body,
          id: nextId,
          status: 0,
          createTime: '2026-11-26 09:00:00'
        },
        ...rows
      ]
      return { code: 0, data: nextId, msg: '' }
    }
  },
  {
    id: 'tenant.update',
    method: 'PUT',
    path: '/system/tenant/update',
    handle: (ctx) => {
      const index = findIndex(ctx.body?.id)
      if (index >= 0) rows[index] = { ...rows[index], ...ctx.body }
      return { code: 0, data: true, msg: '' }
    }
  },
  {
    id: 'tenant.delete',
    method: 'DELETE',
    path: '/system/tenant/delete',
    handle: (ctx) => {
      const index = findIndex(ctx.query.get('id'))
      if (index >= 0) rows.splice(index, 1)
      return { code: 0, data: true, msg: '' }
    }
  },
  {
    id: 'tenant.deleteList',
    method: 'DELETE',
    path: '/system/tenant/delete-list',
    handle: (ctx) => {
      const ids = String(ctx.query.get('ids') || '')
        .split(',')
        .map((v) => Number(v))
        .filter((v) => !Number.isNaN(v))
      rows = rows.filter((row) => !ids.includes(Number(row.id)))
      return { code: 0, data: true, msg: '' }
    }
  }
]
