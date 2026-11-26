# TnInputNumber 用法

> 本体：`<frontend-root>/src/components/TnInputNumber/src/TnInputNumber.vue`（ElInputNumber 薄封装）

## 何时用
契约 `type=number` 的字段（排序、顺序等），替代页面层裸写 `el-input-number`。校验文案「必须是非空整数」照旧由 rules 承担。

## props
| prop | 类型 | 默认 | 说明 |
|---|---|---|---|
| modelValue | number | — | v-model |
| min / max / step / precision | number | — | 数值范围与精度 |
| disabled | boolean | false | 禁用 |
| controlsPosition | string | — | right 时步进器靠右 |
| width | string | 100% | 宽度 |

## 用例
```vue
<TnInputNumber v-model="formData.sort" :min="0" :max="9999" controls-position="right" />
```

## 登记
已登记（`registry/TnInputNumber.yaml`）。
