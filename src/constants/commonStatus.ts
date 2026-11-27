/**
 * 公共能力 common-status-options · 通用「启用/停用」状态选项（系统级唯一来源）
 * 口径：0 启用 / 1 停用（对齐后端 CommonStatusEnum，@/utils/constants）
 * 页面禁止手写状态标签与语义色映射，统一 import 本封装；未知值返回「未知/neutral」不抛错。
 * 落位依据：开发设计-岗位管理.md V1.2 封装审计（清单里确实没有，故新封装，四件套齐备）。
 */
import { CommonStatusEnum } from '@/utils/constants'

export interface TnOption {
  label: string
  value: number
  tone?: 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'primary'
}

export const commonStatusOptions: TnOption[] = [
  { label: '启用', value: CommonStatusEnum.ENABLE, tone: 'success' },
  { label: '停用', value: CommonStatusEnum.DISABLE, tone: 'danger' }
]

export const commonStatusUnknown: TnOption = { label: '未知', value: -1, tone: 'neutral' }

export const commonStatusMetaOf = (value?: number): TnOption =>
  commonStatusOptions.find((o) => o.value === value) || commonStatusUnknown
