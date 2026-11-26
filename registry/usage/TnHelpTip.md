# TnHelpTip 用法

> 组件本体：`<frontend-root>/src/components/TnHelpTip/src/TnHelpTip.vue`

## 何时用
字段说明。输入框下方**禁止**放说明文字；需要说明时在字段名后放本组件，点击 `?` 行内展开、再点收起、默认隐藏。

## props

| prop | 类型 | 默认 | 说明 |
|---|---|---|---|
| text | string | '' | 说明文案，也可用默认插槽 |

## 契约

- 点击 `?` 就地（行内）展开文字，**不用 popover 浮层**（浮层在抽屉内会被 z-index 遮挡）
- 无说明则连 `?` 都不渲染
- 字数计数（如 x/200）不算说明，留在控件内

## 典型用例

```vue
<label>客户全称<TnHelpTip text="如需变更请走列表行内「更名」按钮" /></label>
```

## 门禁登记
已登记（`registry/TnHelpTip.yaml`）。
