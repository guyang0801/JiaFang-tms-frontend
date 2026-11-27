// 岗位管理 · 页面级选项（已改薄）
// 状态项为系统公共口径，唯一来源是封装 commonStatus（@/constants/commonStatus，capability common-status-options）；
// 岗位页直接 import 封装本体，本文件仅保留兼容转调，后续新增岗位特有选项时在此补充。
export { commonStatusMetaOf, commonStatusOptions, commonStatusUnknown } from '@/constants/commonStatus'
export type { TnOption } from '@/constants/commonStatus'
