# TnDetailDrawer

详情抽屉公共壳：标题 + 名称/状态 + 上部主要信息 + 下部 tab。页面不再手写详情头、`el-tabs`、主信息卡片和 tab 分割线。

```vue
<TnDetailDrawer
  v-model="visible"
  title="租户详情"
  name="天津01运输分公司"
  status-text="启用"
  status-tone="success"
  :tabs="[{ name: 'logs', label: '操作记录' }]"
  v-model:active-tab="activeTab"
>
  <template #main>
    <div class="detail-section">租户信息 / 租户配置</div>
  </template>
  <template #tab-logs>
    <div>操作记录</div>
  </template>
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
| tabs | TnDetailTab[] | `[]` | tab 定义；详情页当前只允许一个「操作记录」 |
| activeTab | string | — | 当前 tab，支持 `v-model:active-tab` |

## slots

| slot | 说明 |
|---|---|
| main | 上部主要信息，统一包在浅灰卡片内 |
| meta | 状态旁的业务标识，如「平台租户」 |
| tab-<name> | 对应 tab 的内容 |
| footer | 透传 `TnDrawer` 底部按钮区 |

## 契约

- 详情页固定「上部主要信息（业务信息 + 业务配置）+ 下部单 tab 操作记录」结构。
- 页面只注入 `#main` 与 `#tab-<name>`，禁止再写 `el-tabs`、详情头、主信息卡边框和 tab 下划线。
- 主信息内部的分组标题与两列字段由页面用 `div` 组合，但不得再包一层详情抽屉。
