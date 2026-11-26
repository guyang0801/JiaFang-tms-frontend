/**
 * 默认请求（'@/config/axios'）的业务错误对象
 *
 * 后端返回的业务码不是成功码时，响应拦截器统一提示后以本对象 reject，
 * 调用方 catch 到的 error.message 即后端 msg，可直接展示或按业务码分支处理，
 * 不再是无法取到原因的 'error' 字符串。
 *
 * 提示策略：拦截器默认提示一次；请求配置 silentErrorMessage 为 true 时拦截器不提示，
 * 由调用方自行展示 error.message，避免重复弹窗。
 */
export interface ServiceError extends Error {
  /** 后端业务码；500 / 901 等为拦截器识别出的错误码 */
  code?: number | string
  /** 后端原始响应体（含 code / msg / data），便于读取业务字段 */
  data?: unknown
}

export const createServiceError = (
  msg: string,
  code?: number | string,
  data?: unknown
): ServiceError => Object.assign(new Error(msg), { name: 'ServiceError', code, data })

export const isServiceError = (error: unknown): error is ServiceError =>
  error instanceof Error && error.name === 'ServiceError'
