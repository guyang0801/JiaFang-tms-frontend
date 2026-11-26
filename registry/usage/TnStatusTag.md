# TnStatusTag 用法

> 组件本体：`<frontend-root>/src/components/TnStatusTag/src/TnStatusTag.vue`

## 何时用
表格状态列、详情状态字段——凡六档语义状态，统一用本组件，禁页面手写 `el-tag` + 颜色字面量。查询条件标签（closable）也用本组件。

## props

| prop | 类型 | 默认 | 说明 |
|---|---|---|---|
| tone | `success\|warning\|danger\|info\|neutral\|primary` | `neutral` | 语义档位（primary=任务中心"处理中"） |
| text | string | '' | 显示文本，也可用默认插槽 |
| size | EP size | `small` | 标签尺寸 |
| effect | EP effect | `light` | 默认浅底 |
| closable | boolean | false | 查询条件标签可关闭（@close 走 attrs 透传） |
| plain | boolean | false | 纯文字形态，用于套餐等非状态信息；不渲染胶囊底色 |

## 契约

- 语义档位：success / warning / danger / info / neutral / primary，底色与文字全部取 `--pill-*` 令牌
- 13px 胶囊文字对比度必须 ≥ 4.5:1；语义色只表达状态，套餐等元信息用 `plain`

## 典型用例

```vue
<TnStatusTag tone="success" text="有效" />
<TnStatusTag tone="danger">{{ row.status }}</TnStatusTag>
```

## 门禁登记
已登记（`registry/TnStatusTag.yaml`）。
