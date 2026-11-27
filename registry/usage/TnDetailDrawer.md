# TnDetailDrawer

详情抽屉公共壳：标题 + 名称/状态 + 上部主要信息 + 下部页签区。页面不再手写详情头、`el-tabs`、主信息卡片和 tab 分割线。

```vue
<TnDetailDrawer
  v-model="visible"
  title="角色详情"
  name="调度员"
  status-text="启用"
  status-tone="success"
  :tabs="[
    { name: 'permission', label: '功能权限' },
    { name: 'dataScope', label: '数据权限' },
    { name: 'members', label: '成员' },
    { name: 'logs', label: '操作日志' }
  ]"
  v-model:active-tab="activeTab"
>
  <template #main>
    <div>上方固定基本信息</div>
  </template>
  <template #tab-permission><div>只读权限树</div></template>
  <template #tab-dataScope><div>只读数据范围</div></template>
  <template #tab-members><div>只读成员列表</div></template>
  <template #tab-logs><div>操作日志时间线</div></template>
</TnDetailDrawer>
```

## props

| prop | 类型 | 默认 | 说明 |
|---|---|---|---|
| modelValue | boolean | `false` | 抽屉显隐 |
| title | string | `详情` | 抽屉标题 |
| size | string/number | `720px` | 抽屉宽度 |
| name | string | — | 主体名称，显示在详情头 |
| statusText | string | — | 状态文案，空则不显示状态标签 |
| statusTone | string | `neutral` | 状态色调，透传 `TnStatusTag` |
| tabs | TnDetailTab[] | `[]` | tab 定义；支持单 tab（如租户详情操作记录）与多 tab 组合（如角色详情四页签），顺序即页签顺序 |
| activeTab | string | — | 当前 tab，支持 `v-model:active-tab` |

## slots

| slot | 说明 |
|---|---|
| main | 上部主要信息，统一包在浅灰卡片内 |
| meta | 状态旁的业务标识，如「平台租户」 |
| tab-<name> | 对应 tab 的内容 |
| footer | 透传 `TnDrawer` 底部按钮区 |

## 契约

- 详情页固定「上部主要信息 + 下部页签区」结构；页签数量由业务决定（单 tab 操作记录，或多 tab 组合如角色详情的功能权限/数据权限/成员/操作日志四页签）。
- 页面只注入 `#main` 与 `#tab-<name>`，禁止再写 `el-tabs`、详情头、主信息卡边框和 tab 下划线。
- 主信息内部的分组标题与两列字段由页面用 `div` 组合，但不得再包一层详情抽屉。
- 多页签详情的默认页签通过 `v-model:active-tab` 指定（如角色详情默认「功能权限」）。
