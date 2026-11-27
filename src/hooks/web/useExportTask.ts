import { reactive, ref } from 'vue'

/**
 * 异步导出任务（公共能力 io.export 的方法层）
 *
 * 页面只提供提交/查询/下载三个接口适配与当前查询参数，
 * 任务轮询、状态归一、任务条目生成统一收口在这里。
 */
export interface ExportTaskApi<T> {
  submit: (params: T) => Promise<{ id: string; fileName?: string }>
  query: (id: string) => Promise<{ status: string; summary?: string }>
  download: (id: string) => Promise<void> | void
}

export interface ExportTaskItem {
  id: string
  name: string
  type: '导出'
  status: string
  tone: 'primary' | 'success' | 'danger'
  summary: string
  time: string
}

export function useExportTask<T>(api: ExportTaskApi<T>) {
  const tasks = ref<ExportTaskItem[]>([])
  const polling = new Map<string, number>()

  const toneOf = (status: string): ExportTaskItem['tone'] =>
    status === '成功' ? 'success' : status === '失败' ? 'danger' : 'primary'

  const syncTask = async (item: ExportTaskItem) => {
    try {
      const result = await api.query(item.id)
      item.status = result.status
      item.tone = toneOf(result.status)
      item.summary = result.summary || (result.status === '成功' ? '任务中心可下载 .xlsx' : '')
      if (result.status === '处理中') {
        polling.set(item.id, window.setTimeout(() => syncTask(item), 1500))
      } else {
        polling.delete(item.id)
      }
    } catch {
      item.status = '失败'
      item.tone = 'danger'
      item.summary = '任务状态查询失败'
      polling.delete(item.id)
    }
  }

  const submitExport = async (params: T, fileName: string) => {
    const created = await api.submit(params)
    // reactive 包装：syncTask 闭包与模板必须持有同一代理，否则轮询改 status 不触发重渲染
    const item = reactive<ExportTaskItem>({
      id: created.id,
      name: created.fileName || fileName,
      type: '导出',
      status: '处理中',
      tone: 'primary',
      summary: '生成中…',
      time: new Date().toLocaleString('zh-CN', { hour12: false })
    } as ExportTaskItem)
    tasks.value.unshift(item)
    polling.set(item.id, window.setTimeout(() => syncTask(item), 800))
    return item
  }

  const downloadTask = async (id: string) => {
    await api.download(id)
  }

  const clear = () => {
    polling.forEach((timer) => window.clearTimeout(timer))
    polling.clear()
  }

  return { tasks, submitExport, downloadTask, clear }
}
