import type { AxiosAdapter } from 'axios'
import { createMockAdapter } from './adapter-core'
import { service } from '@/config/axios/service'

// 登录页已在 S5 毕业接真接口，登录 mock 已删除；后续页面按契约继续在此登记
export const mockRoutes: any[] = []

let installed = false

export function installMock(): AxiosAdapter | undefined {
  if (installed) return undefined
  installed = true
  const original = service.defaults.adapter
  service.defaults.adapter = createMockAdapter(mockRoutes, original)
  return original
}
