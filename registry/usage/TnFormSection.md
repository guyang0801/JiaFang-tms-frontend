# TnFormSection

表单抽屉分组：编号圆点 + 标题 + 一句说明 + 浅色标题栏 + 边框卡片，对应黄金件 `tn-form-group`。

```vue
<TnFormSection title="基本信息" description="租户身份、套餐与联系人" index="01">
  <TnForm :fields="baseFields" :model="form" :rules="rules" :column-count="2" />
</TnFormSection>
```

页面只通过 `title`、`description`、`index` 与默认插槽注入内容，不自行写分组边框、标题样式或标题下分割线。

## props

| prop | 类型 | 默认 | 说明 |
|---|---|---|---|
| title | string | — | 分组标题 |
| description | string | — | 标题下一句说明，控制在 24 字内 |
| index | string/number | — | 分组编号，建议两位（01/02） |
| span | number | — | 预留栅格跨列 |

## 契约

- 标题栏背景 `--tn-050`、卡片白底、1px `--tn-200` 边框、`--tn-radius-md` 圆角
- 表单抽屉必须复用本组件，禁止另写一套分组边框；详情抽屉改用 `TnDetailDrawer` 的主信息区。
