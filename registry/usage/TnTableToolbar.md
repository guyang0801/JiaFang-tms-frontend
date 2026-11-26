# TnTableToolbar 用法

> 本体：`<frontend-root>/src/components/TnTableToolbar/src/TnTableToolbar.vue`（块级组件：TnButton）
> 能力登记：`capabilities.yaml` → `table.toolbar`（reuse: mandatory）

## 何时用

列表页表格上方的工具条：批量动作 + 工具入口。主按钮条模式下「已选 N 项」统一放表格标题区（`共 N 个…` 之后），工具条内不重复；旧批量条模式保留左侧「已选 N 项 + 清空 + 批量动作」。
页面不再自己写批量操作条与工具按钮组。

## props

| prop | 类型 | 默认 | 说明 |
|---|---|---|---|
| selectedCount | number | 0 | 选中条数，来自 `TnTable` 的 `selection-change` |
| total | number | undefined | 传了才显示「共 N 条」 |
| actions | `{key,label,variant?,icon?}[]` | `[]` | 批量动作；危险动作用 `variant: 'danger'` |
| showRefresh | boolean | true | 显示刷新 |
| showImport | boolean | false | 显示导入（打开导入抽屉由页面接） |
| showExport | boolean | false | 显示导出（走任务中心，前端同步导出恒禁） |
| showColumns | boolean | true | 显示列设置 |
| hideBatchWhenEmpty | boolean | true | 未选中时隐藏批量区 |

## 事件

`action(key)` / `clear` / `refresh` / `import` / `export` / `columns`

## 契约

- 未选中时批量动作恒 `disabled`（主按钮条模式同样生效）；`hideBatchWhenEmpty` 默认隐藏整个批量区
- 主按钮条模式只保留一个渐变主按钮；「已选 N 项」由页面放在表格标题区，不在工具条按钮区重复
- 批量动作只声明语义（key/label），二次确认仍用 `TnDialog`，由页面接 `action`
- 导出一律进任务中心，本组件只发事件，不发起同步下载
- 危险动作恒最右且 `variant: 'danger'`

## 用例

```vue
<TnTableToolbar
  :selected-count="checkedIds.length"
  :total="total"
  :actions="[
    { key: 'enable', label: '批量启用' },
    { key: 'delete', label: '批量删除', variant: 'danger' }
  ]"
  show-import
  show-export
  @action="onAction"
  @clear="checkedIds = []"
  @columns="settingOpen = true"
/>
```

## 登记

已登记（`registry/TnTableToolbar.yaml` + `component-registry.json`）。
