# TnDatePicker 用法

> 本体：`<frontend-root>/src/components/TnDatePicker/src/TnDatePicker.vue`（ElDatePicker 封装）

## 何时用
单日期用 `type="date"`，日期范围用**单个** `type="daterange"`（禁拆两个输入框），沿用若依观感。

## props

| prop | 类型 | 默认 | 说明 |
|---|---|---|---|
| modelValue | string/array/Date | — | v-model；daterange 时为 `[start,end]` |
| type | date/daterange/datetime/datetimerange/month/year | `date` | 控件类型 |
| rangeSeparator / startPlaceholder / endPlaceholder | string | 至/开始日期/结束日期 | 区间文案 |
| valueFormat | string | `YYYY-MM-DD` | 值格式 |
| placeholder / size / disabled / clearable / width | — | — | 常规属性 |

## 契约
- 范围必须一个 daterange 组件（不是两个 el-date-picker）
- 字体继承 `--tn-font`，与正文同源

## 用例
```vue
<TnDatePicker v-model="form.signDate" type="date" />
<TnDatePicker v-model="form.range" type="daterange" />
```

## 登记
已登记（`registry/TnDatePicker.yaml`）。
