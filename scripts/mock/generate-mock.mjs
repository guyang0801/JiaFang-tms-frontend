#!/usr/bin/env node
// 从契约 yaml 机械生成页面级 mock 文件：字段/接口一律取契约，不在此处手写第二份。
// 用法：node scripts/mock/generate-mock.mjs --contract src/views/Login/contract-login.yaml --out src/mock/login.ts
import fs from 'node:fs'
import path from 'node:path'

const args = process.argv.slice(2)
const readArg = (name) => {
  const i = args.indexOf(name)
  if (i < 0 || !args[i + 1]) throw new Error(`缺少参数 ${name}`)
  return args[i + 1]
}

const contractPath = path.resolve(readArg('--contract'))
const outPath = path.resolve(readArg('--out'))
const text = fs.readFileSync(contractPath, 'utf-8')
const lines = text.split(/\r?\n/)

const clean = (value) => {
  const noComment = value.replace(/\s+#.*$/, '').trim()
  return noComment.replace(/^['"]|['"]$/g, '')
}

const sections = new Map()
let current = ''
for (const line of lines) {
  if (!line.trim() || /^\s*#/.test(line)) continue
  const top = /^([A-Za-z_][\w-]*):\s*(.*)$/.exec(line)
  if (top) {
    current = top[1]
    sections.set(current, [line])
    continue
  }
  if (current) sections.get(current).push(line)
}

const menu = clean(sections.get('menu')?.[0]?.replace(/^menu:\s*/, '') || '')
if (!menu) throw new Error('契约缺少 menu')

const fields = []
const fieldLines = (sections.get('fields') || []).filter((l) => /^\s{2,}/.test(l))
for (const line of fieldLines) {
  if (/^\s+-\s+name:/.test(line)) {
    fields.push({ name: clean(line.replace(/^\s+-\s+name:\s*/, '')) })
    continue
  }
  const pair = /^\s+([\w]+):\s*(.*)$/.exec(line)
  if (pair && fields.length) fields[fields.length - 1][pair[1]] = clean(pair[2])
}
if (!fields.length) throw new Error('契约 fields 为空')

const apis = {}
for (const line of sections.get('apis') || []) {
  const pair = /^\s{2}([\w]+):\s*(\S+)/.exec(line)
  if (pair) apis[pair[1]] = clean(pair[2])
}
if (!apis.tenantByName || !apis.login) throw new Error('契约 apis 缺 tenantByName/login')

const fieldLiteral = fields
  .map((f) => `  { name: '${f.name}', label: '${f.label || f.name}', type: '${f.type || 'text'}', required: ${f.required === 'true'}, in_form: ${f.in_form !== 'false'} }`)
  .join(',\n')

const output = `// 本文件由 scripts/mock/generate-mock.mjs 从 contract-login.yaml 机械生成，勿手改。
// 契约：${path.basename(contractPath)}；字段与接口路径均以契约为准。
import type { MockRoute } from './adapter-core'
import { failure, generateRecord, success, type MockField } from './generator'

export const ${menu}Fields: MockField[] = [
${fieldLiteral}
]

export const ${menu}Mock: MockRoute[] = [
  {
    id: '${menu}.tenantByName',
    method: 'GET',
    path: '${apis.tenantByName}',
    handle: ({ query }) => {
      const name = (query.get('name') || '').trim()
      if (!name) return failure(400, '分公司名称不能为空')
      if (name === '未知分公司') return failure(400, '分公司名称不存在')
      return success(1)
    }
  },
  {
    id: '${menu}.login',
    method: 'POST',
    path: '${apis.login}',
    handle: ({ body }) => {
      if (!body?.tenantName || !body?.username || !body?.password) return failure(400, '登录参数不完整')
      if (!body?.captchaVerification) return failure(400, '滑块验证未通过')
      if (body.username === 'locked') return failure(423, '账号已锁定')
      return success({
        ...generateRecord(${menu}Fields),
        accessToken: 'mock-access-token',
        refreshToken: 'mock-refresh-token',
        tenantName: body.tenantName,
        username: body.username
      })
    }
  }
]
`

fs.mkdirSync(path.dirname(outPath), { recursive: true })
fs.writeFileSync(outPath, output, 'utf-8')
console.log(`MOCK-GEN PASS: ${fields.length} fields / ${Object.keys(apis).length} apis -> ${outPath}`)
