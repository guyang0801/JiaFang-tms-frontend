import { reactive, ref } from 'vue'

/**
 * 二次确认（公共能力 ui.confirm 的方法层）
 *
 * 只做状态机与执行，弹窗仍是登记件 TnDialog——页面渲染一个
 * `<TnDialog v-model="confirmState.visible" :title="confirmState.title">` 即可，
 * 不再每页重复写 visible/title/text/danger/loading/action 六件套。
 *
 * 用法：
 *   const { confirmState, confirmLoading, askConfirm, runConfirm } = useConfirm()
 *   askConfirm('删除租户', '删除后不可恢复', async () => { await api.del(id) })
 *   // 模板：<TnDialog :model-value="confirmState.visible" ...> + 确定按钮 :loading="confirmLoading" @click="runConfirm"
 */

export interface ConfirmState {
  visible: boolean
  title: string
  text: string
  /** true = 危险动作，确定键走 danger 样式 */
  danger: boolean
  /** 确定键文案 */
  okText: string
}

type ConfirmAction = () => Promise<void> | void

export function useConfirm() {
  const confirmState = reactive<ConfirmState>({
    visible: false,
    title: '',
    text: '',
    danger: true,
    okText: '确定'
  })
  const confirmLoading = ref(false)
  let action: ConfirmAction | null = null

  const askConfirm = (
    title: string,
    text: string,
    fn: ConfirmAction,
    danger = true,
    okText = '确定'
  ) => {
    confirmState.title = title
    confirmState.text = text
    confirmState.danger = danger
    confirmState.okText = okText
    action = fn
    confirmState.visible = true
  }

  const closeConfirm = () => {
    confirmState.visible = false
    action = null
  }

  const runConfirm = async () => {
    if (!action) return
    confirmLoading.value = true
    try {
      await action()
      confirmState.visible = false
      action = null
    } catch {
      // 请求层已统一提示，失败保持弹窗打开，用户可重试或取消
    } finally {
      confirmLoading.value = false
    }
  }

  return { confirmState, confirmLoading, askConfirm, closeConfirm, runConfirm }
}
