import axios, { type AxiosAdapter } from 'axios'
import { createMockAdapter } from './adapter-core'
import { service } from '@/config/axios/service'
import { postMockRoutes } from './post'
import { roleMockRoutes } from './role'
import { carrierAccountMockRoutes } from './carrier-account'
import { noRuleMockRoutes } from './no-rule'

// 登录页已在 S5 毕业接真接口，登录 mock 已删除；后续页面按契约在此登记。
// mock 按菜单作用域开关：VITE_MOCK=true 全开；VITE_MOCK_<SCOPE>=true 只开该菜单
// （如 VITE_MOCK_POST=true）。未开Scope 的菜单请求照常走真实后端。
// 行政区划 mock 已在 S5 毕业删除（2026-11-27，页面接真接口 /system/area/*）。
// 字典管理 mock 已在 S5 毕业删除（2026-11-27，页面接真接口 /system/dict-type/*、/system/dict-data/*、/system/dict/export-task*）。
// 组织管理 mock 已在 S5 毕业删除（2026-11-27，页面接真接口 /system/organization/*）。
// 菜单管理 mock 已在 S5 毕业删除（2026-11-27，页面接真接口 /system/menu/*）。
const mockGroups: { scope: string; routes: any[] }[] = [
  { scope: 'POST', routes: postMockRoutes },
  { scope: 'ROLE', routes: roleMockRoutes },
  // 承运商账号管理原型态（S3）：含本页全部接口 + 角色简单列表（角色下拉原型数据源）
  { scope: 'CARRIER_ACCOUNT', routes: carrierAccountMockRoutes },
  // 单据编号规则原型态（S3）：规则 CRUD/预览/导出任务中心（VITE_MOCK_NO_RULE）
  { scope: 'NO_RULE', routes: noRuleMockRoutes },
  // 操作日志与审计 mock 已在 S5 毕业删除（2026-11-27，三 Tab 接真接口：
  // 操作日志 /system/operate-log、登录日志 /system/login-log、导出任务 /system/export-task）
  // 消息中心 mock 已在 S5 毕业删除（2026-11-27，10 页接真接口：
  // 站内信三页 /notify-message、/notify-template；通知公告 /system/notice/*；
  // 短信 /system/sms-*/*；邮箱 /system/mail-*/*；补点 resend/export-task/my-delete）
]

const globalMockOn = import.meta.env.VITE_MOCK === 'true'

export const mockRoutes: any[] = mockGroups
  .filter((g) => globalMockOn || import.meta.env[`VITE_MOCK_${g.scope}`] === 'true')
  .flatMap((g) => g.routes)

let installed = false

export function installMock(): AxiosAdapter | undefined {
  if (installed) return undefined
  installed = true
  const original = service.defaults.adapter
  // axios 1.x 的 adapter 可能是 ['xhr','http','fetch'] 字符串数组：先解析成可调用适配器，
  // 否则未登记的接口会走 original(config) 直接抛「original is not a function」
  const passthrough: AxiosAdapter =
    typeof original === 'function'
      ? (original as AxiosAdapter)
      : axios.getAdapter(original || axios.defaults.adapter)
  service.defaults.adapter = createMockAdapter(mockRoutes, passthrough)
  return passthrough
}
