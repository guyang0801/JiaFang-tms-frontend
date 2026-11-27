// 租户管理 · 枚举与选项常量（契约字段派生，页面与表单共用，禁止散落硬编码）
// 状态口径：0 待启用 / 1 启用 / 2 停用（PRD §7 字段字典；启用中禁删、有在途业务禁停）
//   状态是 PRD 定死的封闭三态且与框架 CommonStatusEnum 编码冲突，保持前端常量，不走系统字典；
// 套餐口径：DEC-010 定死两档，但套餐 id 以 tenant_package 表为准——
//   选项统一从 /system/tenant-package/get-simple-list（只含启用）拉取，禁止写死套餐自增 id。
import { ref } from 'vue'
import { getSimpleTenantPackageList } from '@/api/system/tenant'

export interface TnOption {
  label: string
  value: number
  tone?: 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'primary'
}

export const statusOptions: TnOption[] = [
  { label: '待启用', value: 0, tone: 'warning' },
  { label: '启用', value: 1, tone: 'success' },
  { label: '停用', value: 2, tone: 'danger' }
]

/** 套餐选项：接口驱动（只含启用态）；加载失败保持为空，展示兜底「-」，下次打开自动重试 */
export const packageOptions = ref<TnOption[]>([])

let packageOptionsLoaded = false

export const ensurePackageOptions = async (): Promise<void> => {
  if (packageOptionsLoaded) return
  packageOptionsLoaded = true
  try {
    const list = await getSimpleTenantPackageList()
    packageOptions.value = (list ?? []).map((item) => ({
      label: item.name,
      value: item.id,
      tone: 'info'
    }))
  } catch {
    packageOptionsLoaded = false
  }
}

/** 新增租户的套餐默认值：优先「分公司套餐」（DEC-010），否则取第一个启用套餐 */
export const defaultPackageId = (): number | undefined =>
  packageOptions.value.find((o) => o.label === '分公司套餐')?.value ?? packageOptions.value[0]?.value

export const packageNameOf = (value?: number): string =>
  packageOptions.value.find((o) => o.value === value)?.label || '-'

export const statusMetaOf = (value?: number): TnOption =>
  statusOptions.find((o) => o.value === value) || { label: '未知', value: -1, tone: 'neutral' }

/** 平台租户（芋道租户 1 改名「集团总部」）：无启停、无删除（PRD A-10） */
export const isPlatformTenant = (row: any): boolean => Number(row?.id) === 1
