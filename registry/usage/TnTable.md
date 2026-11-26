# TnTable 用法

> 组件本体：`<frontend-root>/src/components/TnTable/src/TnTable.vue`

## 何时用
管理类列表页的数据表。基于 `ElTable` 薄封装，固化项目表头渐变、斑马纹、居中、hover 高亮，页面不再写视觉代码。

## props

| prop | 类型 | 默认 | 说明 |
|---|---|---|---|
| columns | `Array<Column>` | `[]` | 列定义，来源契约 fields 的 in_list 子集。Column 支持 `type:'selection'|'index'`、`prop`、`label`、`width`、`minWidth`、`fixed`、`align`、`headerAlign`、`showOverflowTooltip`、`formatter(row,col)`、`slot`（具名列插槽）、`token`（透传 data-token） |
| data | array | `[]` | 行数据 |
| loading | boolean | false | 加载态 |
| opsWidth | number | 0 | 操作列宽度，0=不渲染；非 0 时提供 `#ops` 插槽 |
| opsFixed | boolean/string | true | 操作列冻结（fixed=right） |
| rowKey | string | — | 行 key |
| indexOffset | number | 0 | 序号列偏移，传 `(pageNo-1)*pageSize` 得公式序号 |
| selectable | `(row)=>boolean` | — | 选择列可勾选判据 |
| stickyHeader | boolean | false | 表头吸顶，开启后表格内部滚动 |
| maxHeight | string/number | `calc(100vh - 340px)` | 吸顶时表格最大高度，按一屏扣减页头/查询/工具栏/分页 |
| headerAlign | string | `center` | 表头水平对齐，默认居中；列定义可用 `headerAlign` 单列覆盖 |

## 事件
- `selection-change(rows)`：选择列变化（替代裸 el-table 的 @selection-change）
- `row-click(row, column, event)`

## 列插槽作用域
`{ row, index, col, value }`——可 dict-tag/dictType/formatDate 等自定义渲染。

## 契约

- 表头浅蓝渐变 `--tn-grad-thead` + 居中；偶数行 `--tn-zebra`、奇数行白、hover `--tn-row-hover`
- 操作列固定右侧，内容由 `#ops` 插槽提供（用 TnButton variant=text；删除危险色恒最后）
- 列定义必须纯常量字面量或在 `ref(loadColumns())`（历史豁免），禁在模板里现拼

## 典型用例

```vue
<TnTable :columns="columns" :data="list" :loading="loading" :ops-width="200" sticky-header>
  <template #status="{ row }"><TnStatusTag :tone="row.tone" :text="row.status" /></template>
  <template #ops="{ row }">
    <TnButton variant="text" @click="edit(row)">修改</TnButton>
    <TnButton variant="text" class="op-del" @click="del(row)">删除</TnButton>
  </template>
</TnTable>
```

## 门禁登记
已登记（`registry/TnTable.yaml`）。
