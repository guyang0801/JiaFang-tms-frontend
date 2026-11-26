import { computed, ref } from 'vue'

/**
 * 脏检查（公共能力 ui.dirty-check）
 *
 * 用途：编辑态抽屉/表单离开前，按契约字段比对当前值与基线，未保存则拦截。
 * 纪律（DESIGN §六）：只针对本对象，禁全量流水；二次确认统一用 TnDialog。
 *
 * 用法（必须解构：模板只对顶层 ref 自动解包，`dirty.isDirty` 拿到的是 Ref 对象）：
 *   const { isDirty, changedFields, snapshot, restore, guard } = useDirtyCheck(() => form)
 *   snapshot()                 // 打开抽屉 / 拿到详情后记基线
 *   isDirty                    // 计算属性，模板可直接用
 *   changedFields              // 变更字段名列表（调试与提示都用得上）
 *   const ok = await guard(() => askConfirm())   // 脏则弹确认，返回是否放行
 */

export interface DirtyCheckOptions {
  /** 不参与比对的字段（如 id、updatedTime、内部状态） */
  ignore?: string[]
  /** 自定义相等判断（默认按归一化 JSON 比对） */
  equal?: (a: unknown, b: unknown) => boolean
}

type Plain = Record<string, any>

/** 归一化：递归按 key 排序、丢掉 undefined，保证同一份数据序列化稳定 */
function normalize(value: any): any {
  if (value === null || typeof value !== 'object') return value
  if (value instanceof Date) return value.toISOString()
  if (Array.isArray(value)) return value.map((v) => normalize(v))
  const keys = Object.keys(value)
    .filter((k) => value[k] !== undefined)
    .sort()
  const out: Plain = {}
  for (const k of keys) out[k] = normalize(value[k])
  return out
}

function stableStringify(value: any): string {
  try {
    return JSON.stringify(normalize(value))
  } catch {
    return ''
  }
}

export function useDirtyCheck<T extends Plain>(source: () => T, options: DirtyCheckOptions = {}) {
  const ignore = new Set(options.ignore || [])
  /** 基线快照（字符串），空串表示尚未登记基线 */
  const baseline = ref('')
  const baselineRaw = ref<T | null>(null)

  const pick = (obj: T): Plain => {
    const out: Plain = {}
    for (const k of Object.keys(obj || {})) {
      if (ignore.has(k)) continue
      out[k] = (obj as Plain)[k]
    }
    return out
  }

  /** 当前值与基线的差异字段 */
  const changedFields = computed<string[]>(() => {
    const cur = pick(source() || ({} as T))
    const base = baselineRaw.value ? pick(baselineRaw.value) : {}
    const keys = new Set([...Object.keys(cur), ...Object.keys(base)])
    const diff: string[] = []
    for (const k of keys) {
      const a = normalize(cur[k])
      const b = normalize(base[k])
      const same = options.equal ? options.equal(a, b) : stableStringify(a) === stableStringify(b)
      if (!same) diff.push(k)
    }
    return diff
  })

  const isDirty = computed(() => {
    if (!baseline.value) return false
    if (options.equal) {
      const cur = pick(source() || ({} as T))
      return !options.equal(normalize(cur), normalize(baselineRaw.value))
    }
    return stableStringify(pick(source() || ({} as T))) !== baseline.value
  })

  /** 记录基线；不传则取当前值（打开抽屉、详情回填完成后调用） */
  const snapshot = (next?: T) => {
    const raw = next ?? source()
    baselineRaw.value = JSON.parse(JSON.stringify(pick(raw ?? ({} as T))))
    baseline.value = stableStringify(pick(raw ?? ({} as T)))
  }

  /** 把基线写回对象（「取消修改」用），要求 source 返回可写响应式对象 */
  const restore = () => {
    const target = source()
    if (!target || !baselineRaw.value) return
    Object.assign(target, JSON.parse(JSON.stringify(baselineRaw.value)))
  }

  /** 清除基线（关闭抽屉后调用，避免下次误判） */
  const clear = () => {
    baseline.value = ''
    baselineRaw.value = null
  }

  /**
   * 离开拦截：脏则先问（ask 返回 true 才放行），干净直接放行。
   * ask 由页面用 TnDialog 实现；不做成隐式弹窗，避免组件层藏 UI。
   */
  const guard = async (ask: () => Promise<boolean>): Promise<boolean> => {
    if (!isDirty.value) return true
    return await ask()
  }

  return { isDirty, changedFields, snapshot, restore, clear, guard }
}
