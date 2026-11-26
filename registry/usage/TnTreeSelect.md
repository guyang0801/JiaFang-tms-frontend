# TnTreeSelect 用法

> 本体：`<frontend-root>/src/components/TnTreeSelect/src/TnTreeSelect.vue`（ElTreeSelect 薄封装）

## 何时用
上级部门/分类树选择（契约 `type=tree` 或配方树表的主键选择），替代页面层裸写 `el-tree-select`。

## props
| prop | 类型 | 默认 | 说明 |
|---|---|---|---|
| modelValue | string/number/array | — | v-model |
| data | array | [] | 树数据 |
| props | object | {value:'id',label:'name',children:'children'} | 字段映射 |
| multiple / checkStrictly | boolean | false | 多选 / 父子独立 |
| clearable / filterable | boolean | true/false | 清空 / 搜索 |
| placeholder | string | 请选择 | 占位 |

## 用例
```vue
<TnTreeSelect v-model="formData.deptId" :data="deptOptions" placeholder="请选择归属部门" />
```

## 登记
已登记（`registry/TnTreeSelect.yaml`）。
