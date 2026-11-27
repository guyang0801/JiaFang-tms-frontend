# commonStatus · 通用启用/停用状态选项（common-status-options）

> 本体：`src/constants/commonStatus.ts` · 登记条目：`registry/commonStatus.yaml` · AST 白名单：`project-allow`（`@/constants/commonStatus`）· 示例：`src/views/dev/component-library/components/commonStatusExample.vue`

## 为什么封装

系统管理各菜单（岗位/租户/用户/角色…）都存在「启用/停用」两态字段，此前各页手写标签与语义色映射，口径漂移。本封装把「选项数组 + 标签映射 + 未知兜底」收敛为系统级唯一来源，落位依据《开发设计-岗位管理.md》封装审计表。

## API

| 导出 | 类型 | 说明 |
|---|---|---|
| `commonStatusOptions` | `TnOption[]` | 下拉/筛选选项：启用=0（success）、停用=1（danger） |
| `commonStatusMetaOf(value?)` | `(value?: number) => TnOption` | 值→标签+语义色；未知值返回「未知/neutral」，不抛错 |
| `commonStatusUnknown` | `TnOption` | 兜底项（一般不直接使用） |

状态数值口径对齐后端 `CommonStatusEnum`（0 启用 / 1 停用），勿在页面内定义同义映射。

## 用法

```ts
// 筛选/高级搜索选项
import { commonStatusOptions, commonStatusMetaOf } from '@/constants/commonStatus'
```

```vue
<!-- 下拉（TnSelect） -->
<TnSelect v-model="form.status" :options="commonStatusOptions" placeholder="请选择状态" />

<!-- 状态标签（TnStatusTag） -->
<TnStatusTag :tone="commonStatusMetaOf(row.status).tone" :text="commonStatusMetaOf(row.status).label" />
```

## 纪律

- 页面出现手写的「启用/停用」标签或语义色三元组 = 违反封装纪律，门禁对账项。
- 新菜单需要三态以上状态（如 0 待启用/1 启用/2 停用）时，另立独立封装，不得改本两态口径。
