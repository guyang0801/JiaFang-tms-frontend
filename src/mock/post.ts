// 岗位管理页面级 Mock（原型态，一页一文件；S5 毕业 = 删本文件 + registry 对应记录同步删除）
// 数据由契约字段经 generator 机械生成，页面不手写数据结构（CODING §五）
import { generateRecord } from './generator'
import type { MockRoute } from './adapter-core'

const fields = [
  { name: 'name', label: '岗位名称', type: 'text', required: true, in_form: true },
  { name: 'code', label: '岗位编码', type: 'text', required: true, in_form: true },
  { name: 'remark', label: '备注', type: 'text', required: false, in_form: true }
]

const buildRows = (count: number): any[] =>
  Array.from({ length: count }, (_, i) => {
    const seed = i + 1
    const base = generateRecord(fields, seed)
    return {
      id: seed,
      name: base.name,
      code: `GW-${String(seed).padStart(3, '0')}`,
      sort: seed,
      status: seed % 4 === 0 ? 1 : 0,
      createTime: '2026-11-26 09:00:00',
      remark: base.remark,
      creatorName: `管理员${String(seed).padStart(2, '0')}`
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
  const haystack = [row.name, row.code].join(' ')
  return words.some((w) => haystack.includes(w))
}

const filterRows = (query: URLSearchParams) => {
  const name = query.get('name') || ''
  const code = query.get('code') || ''
  const status = query.get('status')
  return rows.filter(
    (row) =>
      matchKeyword(row, query.get('keyword')) &&
      (!name || String(row.name).includes(name)) &&
      (!code || String(row.code).includes(code)) &&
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

export const postMockRoutes: MockRoute[] = [
  {
    id: 'post.page',
    method: 'GET',
    path: '/system/post/page',
    handle: (ctx) => ({ code: 0, data: pageOf(ctx.query), msg: '' })
  },
  {
    id: 'post.get',
    method: 'GET',
    path: '/system/post/get',
    handle: (ctx) => {
      const index = findIndex(ctx.query.get('id'))
      return { code: 0, data: index >= 0 ? rows[index] : null, msg: '' }
    }
  },
  {
    id: 'post.create',
    method: 'POST',
    path: '/system/post/create',
    handle: (ctx) => {
      const nextId = rows.reduce((max, row) => Math.max(max, Number(row.id)), 0) + 1
      rows = [
        {
          ...ctx.body,
          id: nextId,
          sort: Number(ctx.body?.sort ?? nextId),
          status: Number(ctx.body?.status ?? 0),
          createTime: '2026-11-26 09:00:00'
        },
        ...rows
      ]
      return { code: 0, data: nextId, msg: '' }
    }
  },
  {
    id: 'post.update',
    method: 'PUT',
    path: '/system/post/update',
    handle: (ctx) => {
      const index = findIndex(ctx.body?.id)
      if (index >= 0) rows[index] = { ...rows[index], ...ctx.body }
      return { code: 0, data: true, msg: '' }
    }
  },
  {
    id: 'post.delete',
    method: 'DELETE',
    path: '/system/post/delete',
    handle: (ctx) => {
      const index = findIndex(ctx.query.get('id'))
      if (index >= 0) rows.splice(index, 1)
      return { code: 0, data: true, msg: '' }
    }
  },
  {
    id: 'post.deleteList',
    method: 'DELETE',
    path: '/system/post/delete-list',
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
    id: 'post.exportTask.create',
    method: 'POST',
    path: '/system/post/export-task',
    handle: () => ({
      code: 0,
      data: { id: 'post-export-1', status: '成功', fileName: '岗位列表.xlsx', summary: '共 12 条' },
      msg: ''
    })
  },
  {
    id: 'post.exportTask.get',
    method: 'GET',
    path: '/system/post/export-task/:id',
    handle: () => ({
      code: 0,
      data: { id: 'post-export-1', status: '成功', fileName: '岗位列表.xlsx', summary: '共 12 条' },
      msg: ''
    })
  },
  {
    id: 'post.exportTask.download',
    method: 'GET',
    path: '/system/post/export-task/:id/download',
    handle: () => ({ code: 0, data: true, msg: '' })
  }
]
