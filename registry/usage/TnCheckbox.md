# TnCheckbox 用法

> 本体：`<frontend-root>/src/components/TnCheckbox/src/TnCheckbox.vue`（ElCheckbox 薄封装）

## 何时用
列设置/多选勾选，替代页面层裸写 `el-checkbox`。

## props
| prop | 类型 | 默认 | 说明 |
|---|---|---|---|
| modelValue | boolean/array | false | v-model |
| label | string/number/boolean | — | 选中值 |
| disabled | boolean | false | 禁用 |
| indeterminate | boolean | false | 半选 |

## 插槽
`default`（勾选框右侧文字）

## 用例
```vue
<TnCheckbox v-model="col.visible" label="显示" />
```

## 登记
已登记（`registry/TnCheckbox.yaml`）。
