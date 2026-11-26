# TnInput 用法

> 本体：`<frontend-root>/src/components/TnInput/src/TnInput.vue`（ElInput 封装）

## 何时用
文本输入、多行文本、数字输入。编号回显字段用 `disabled` 置灰（不另做组件）。

## props

| prop | 类型 | 默认 | 说明 |
|---|---|---|---|
| modelValue | string/number | — | v-model |
| type | text/textarea/number/password | text | 输入类型 |
| placeholder / size / disabled / clearable | — | — | 常规属性 |
| maxlength / showWordLimit | number/bool | — | 字符计数（框内右侧 x/200） |
| rows | number | 3 | textarea 行数 |
| width | string | 100% | 宽度 |

## 插槽
`prepend` / `append` / `prefix` / `suffix`（透传 ElInput）

## 契约
- 13px 字号、34px 高；字段名称与输入文本同为 13px
- 输入框下方**不放说明文字**；说明用字段名后 TnHelpTip
- 字符计数在框内右侧，不算说明

## 用例
```vue
<TnInput v-model="form.name" maxlength="200" show-word-limit />
<TnInput value="KH-0001" disabled />
```

## 登记
已登记（`registry/TnInput.yaml`）。
