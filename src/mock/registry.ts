import axios, { type AxiosAdapter } from 'axios'
import { createMockAdapter } from './adapter-core'
import { service } from '@/config/axios/service'
import { tenantMockRoutes } from './tenant'

// 登录页已在 S5 毕业接真接口，登录 mock 已删除；后续页面按契约在此登记
export const mockRoutes: any[] = [...tenantMockRoutes]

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
