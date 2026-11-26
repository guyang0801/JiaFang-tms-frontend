# TnQueryDrawer 用法

> 本体：`<frontend-root>/src/components/TnQueryDrawer/src/TnQueryDrawer.vue`（块级组件：TnDrawer + 查询控件）
> 能力登记：`capabilities.yaml` → `query.advanced`（reuse: mandatory）

## 何时用

所有列表页的「高级搜索」抽屉。`TnSearch` 只发 `advanced` 事件，**抽屉一律用本组件**，页面不得再自建
`TnDrawer + 若干 TnInput/TnSelect` 拼搜索表单。

## props

| prop | 类型 | 默认 | 说明 |
|---|---|---|---|
| modelValue | boolean | false | 抽屉显隐（`v-model`） |
| title | string | 高级搜索 | 抽屉标题 |
| size | string \| number | `500px` | 抽屉宽度，按契约 `form.width` 取 500/720/960 |
| fields | TnQueryField[] | `[]` | 字段定义：`{key,label,type,placeholder,options,span,attrs,operators,defaultOperator}`；带 `operators` 进入操作符模式，字段一字段一行平铺 |
| conditions | object | `{}` | 已生效条件，打开时回填成草稿；取消不改外部状态 |
| columnCount | number | 2 | 栅格列数 |

`type` 支持：`input`（默认）、`select`、`date`、`daterange`、`number`。

## 事件

| 事件 | 载荷 | 说明 |
|---|---|---|
| search | `values` | 点「查询」，只带回非空条件，随后自动关闭 |
| reset | - | 点「重置」，清空草稿 |

## 契约

- 字段定义与表格列、接口参数同源，页面不再现拼查询条件
- 高级搜索不做业务分组，统一一字段一行；需要收窄字段时用列设置控制可见列，不在抽屉内加分组标题
- 抽屉内不写校验：查询条件允许为空，空值不进查询串
- 底部固定「重置 / 查询」两键，查询为渐变主按钮且恒最右
- 已选条件以 tag 回显由 `TnSearch` 负责（`conditions` 传入）

## 用例

```vue
<TnSearch :conditions="conditions" @advanced="advOpen = true" @reset="applied = {}" />
<TnQueryDrawer
  v-model="advOpen"
  :fields="fields"
  :conditions="applied"
  @search="applied = $event"
  @reset="applied = {}"
/>
```

## 登记

已登记（`registry/TnQueryDrawer.yaml` + `component-registry.json`）。
