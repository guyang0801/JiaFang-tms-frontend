# TnSelect 用法

> 本体：`<frontend-root>/src/components/TnSelect/src/TnSelect.vue`（ElSelect + ElOption 封装）

## 何时用
下拉选择：字典、枚举、状态等多选项。**二选一枚举禁用本组件**，改用 TnButton radio 平铺。

## props

| prop | 类型 | 默认 | 说明 |
|---|---|---|---|
| modelValue | string/number/array | — | v-model 绑定值 |
| options | `{label,value,disabled?}[]` \| string[] | `[]` | 选项，字符串自动转 label=value |
| placeholder / size / clearable / multiple / disabled / filterable | — | — | 透传 ElSelect |
| width | string | `100%` | 控件宽度 |

## 契约
- 13px 字号、34px 高；字典值用 `options` 传入，禁页面写死 `<el-option>` 标签
- 二选一场景禁用：用平铺 radio-button，不用下拉

## 用例
```vue
<TnSelect v-model="form.type" :options="[{label:'三方物流',value:'3p'},{label:'承运商',value:'carrier'}]" />
```

## 登记
已登记（`registry/TnSelect.yaml`）。
