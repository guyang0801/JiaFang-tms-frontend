import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from 'axios'

export interface MockContext {
  method: string
  path: string
  query: URLSearchParams
  body: any
}

export interface MockRoute {
  id: string
  method: string
  path: string
  handle: (ctx: MockContext) => any
}

export interface MockServedRecord {
  id: string
  path: string
  at: string
}

const parseBody = (data: unknown) => {
  if (!data) return undefined
  if (typeof data === 'string') {
    try {
      return JSON.parse(data)
    } catch {
      return data
    }
  }
  return data
}

export const createMockAdapter = (routes: MockRoute[], original?: AxiosAdapter): AxiosAdapter => {
  return (config: InternalAxiosRequestConfig) => {
    const url = String(config.url || '')
    const path = url.split('?')[0]
    const method = String(config.method || 'GET').toUpperCase()
    const route = routes.find((r) => r.method.toUpperCase() === method && r.path === path)

    if (!route) {
      if (original) return original(config)
      return Promise.reject(new Error(`Mock 未登记接口：${method} ${path}`))
    }

    // query 来源：URL 已带 queryString + axios config.params（adapter 拦截发生在序列化前，params 需手动合并）
    const query = new URLSearchParams(url.includes('?') ? url.slice(url.indexOf('?') + 1) : '')
    const cfgParams = config.params as Record<string, any> | undefined
    if (cfgParams && typeof cfgParams === 'object') {
      for (const [k, v] of Object.entries(cfgParams)) {
        if (v === undefined || v === null || v === '') continue
        if (Array.isArray(v)) {
          if (!v.length) continue
          v.forEach((item, i) => query.append(`${k}[${i}]`, String(item)))
        } else {
          query.append(k, String(v))
        }
      }
    }
    const data = route.handle({ method, path, query, body: parseBody(config.data) })
    const served = ((globalThis as any).__mockServed__ ||= []) as MockServedRecord[]
    served.push({ id: route.id, path, at: new Date().toISOString() })

    const response: AxiosResponse = {
      data,
      status: 200,
      statusText: 'OK',
      headers: {},
      config: config as any
    }
    return Promise.resolve(response)
  }
}
