# TnColumnSetting 用法

> 本体：`<frontend-root>/src/components/TnColumnSetting/src/TnColumnSetting.vue`（块级组件：TnDrawer + TnCheckbox + TnDialog）
> 能力登记：`capabilities.yaml` → `table.columns`（reuse: mandatory）

## 何时用

列表页「列设置」抽屉。**锁定列（选择 / 序号 / 操作）恒显示恒冻结**，不进可拖列表；
业务列可拖拽排序、可勾选显隐、**可逐列自定义冻结（左 / 右 / 不冻结）**，恢复默认需二次确认。

## props

| prop | 类型 | 默认 | 说明 |
|---|---|---|---|
| modelValue | boolean | false | 抽屉显隐（`v-model`） |
| columns | `{prop,label}[]` | `[]` | 业务列，必须与 `TnTable` 的 `columns` 同源（纯常量字面量） |
| visible | string[] | `[]` | 当前可见列 prop；空等于全部可见 |
| defaultVisible | string[] | 首屏 visible | 恢复默认的基准 |
| fixed | `Record<prop,'left'\|'right'\|''>` | `{}` | 业务列当前冻结状态 |
| defaultFixed | 同上 | 全不冻结 | 恢复默认时的冻结状态 |
| locked | `{prop,label}[]` | 选择/序号/操作 | 锁定列展示文案，只读 |
| size | string \| number | `480px` | 抽屉宽度 |

## 事件

| 事件 | 载荷 | 说明 |
|---|---|---|
| update:visible | `string[]` | 确认后的可见列 |
| update:fixed | `Record<prop,'left'\|'right'\|''>` | 确认后的冻结状态 |
| change | `{ visible, order, fixed }` | 可见列 + 排序 + 冻结，页面据此重算 `TnTable` 的 columns |

## 契约

- 可见列必须从契约字段同源派生，禁止页面另写一份列清单
- 选择/序号/操作列恒冻结，不得出现在可勾列表；业务列可自定义冻结左/右
- 取消显示时自动解冻，禁止「隐藏但冻结」组合；勾选冻结会自动补勾可见
- 页面重算 columns 时必须按「左冻结 → 普通 → 右冻结」入列，否则 el-table 固定列错位
- 「恢复默认」必须先二次确认（TnDialog），确认后才重置（显隐、顺序、冻结一起回默认）
- 取消不落盘：抽屉内改动只在点「确定」时交出去

## 用例

```vue
<TnColumnSetting
  v-model="settingOpen"
  :columns="ALL_COLUMNS"
  :visible="visible"
  :default-visible="ALL_COLUMNS.map((c) => c.prop)"
  @change="({ visible: v, order: o }) => { visible = v; order = o }"
/>
```

## 登记

已登记（`registry/TnColumnSetting.yaml` + `component-registry.json`）。
