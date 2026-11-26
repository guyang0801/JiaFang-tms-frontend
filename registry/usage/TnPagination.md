# TnPagination 用法

> 本体：`<frontend-root>/src/components/TnPagination/src/TnPagination.vue`（ElPagination 封装）

## 何时用
所有列表页分页。固化完整 layout 和每页档位，页面不写视觉代码。

## props

| prop | 类型 | 默认 | 说明 |
|---|---|---|---|
| total / page / pageSize | number | 0/1/10 | v-model:page、v-model:pageSize |
| layout | string | `total, sizes, prev, pager, next, jumper` | 总条数+每页+上下页+页码+跳页（缺一不可） |
| pageSizes | number[] | `[10,20,30,50]` | 每页档位 |
| background | boolean | true | 背景色分页按钮 |

## 契约
- layout 必须含 total/sizes/prev/pager/next/jumper 六段
- 默认每页 10 条

## 用例
```vue
<TnPagination v-model:page="pageNo" v-model:page-size="pageSize" :total="total" />
```

## 登记
已登记（`registry/TnPagination.yaml`）。
