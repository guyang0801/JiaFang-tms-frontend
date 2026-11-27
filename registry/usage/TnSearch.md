# TnSearch 用法

> 本体：`<frontend-root>/src/components/TnSearch/src/TnSearch.vue`（块级组件：TnInput + TnButton）

## 何时用
所有列表页的查询区。关键字搜索 + 高级搜索 + 重置，已选条件以 tag 显示在关键字框下方。

## props

| prop | 类型 | 默认 | 说明 |
|---|---|---|---|
| keywordHint | string | 支持名称、编码… | 关键字框占位文案 |
| conditions | `{label,value}[]` \| string[] | `[]` | 已选高级条件，显示为可移除 tag |
| advCount | number | conditions.length | 高级搜索按钮红色角标数 |
| showAdvanced | boolean | `true` | 是否显示「高级搜索」按钮；抽屉内简单搜索等场景可关闭 |

## 事件
`search(keyword)` / `advanced`（打开高级搜索抽屉）/ `reset` / `remove-condition(index)`

## 契约
- 行内不留空白：关键字行与条件 tag 紧贴（margin-top:8px）
- 高级搜索按钮带红色数字角标；已选条件 tag 可点 × 移除
- 高级搜索本身是抽屉（由页面/骨架提供），本组件只发 `advanced` 事件

## 用例
```vue
<TnSearch
  :keyword-hint="contract.list.keywordHint"
  :conditions="selectedConds"
  @search="onSearch"
  @advanced="drawerAdv=true"
  @reset="resetSearch"
  @remove-condition="removeCond"
/>
```

## 登记
已登记（`registry/TnSearch.yaml`）。
