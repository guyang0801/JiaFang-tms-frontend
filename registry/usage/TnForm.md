# TnForm 用法

> 本体：`<frontend-root>/src/components/TnForm/src/TnForm.vue`（ElForm + ElFormItem 封装 + TnHelpTip）

## 何时用
新增/编辑表单（抽屉内或页面两栏）。字段由 `fields` 驱动，标签在上、两列网格、字段名后 `?` 说明。

## props

| prop | 类型 | 默认 | 说明 |
|---|---|---|---|
| model | object | `{}` | 表单数据 v-model |
| fields | `{key,label,required?,help?,span?,slot?}[]` | `[]` | 字段定义；`span:2` 占整行；`help` 字段名后 `?` 行内说明 |
| rules | object | `{}` | 校验规则，required 字段必须声明 |
| labelWidth / disabled | — | auto/false | 常规属性 |
| raw | boolean | false | true=直接透传默认插槽（配方表单模板 `@slot` 围栏内逐字段展开 el-form-item 的场景），仍暴露 validate 等句柄 |
| inline | boolean | false | true=搜索卡一行排布（字段插槽平铺，无 label 网格） |
| columnCount | number | 2 | 非 inline 时的网格列数 |
| fields[].rules | object | — | 字段内联校验规则，自动并入 rules（无需逐字段写 :rules） |

## 暴露句柄（保留 formRef.validate() 行为契约）
`validate(cb)` / `validateField(props, cb)` / `resetFields()` / `clearValidate(props)` / `formRef`

```ts
const formRef = ref<InstanceType<typeof TnForm>>()
const ok = await formRef.value?.validate()
```

## 插槽
- 每个字段的具名插槽（名=`slot || key`）放具体控件（TnSelect/TnDatePicker/TnInput 等）
- `#footer` 放按钮区

## 契约
- 字段名称与输入文本同为 13px；必填字段红色 `*`；说明用字段名后 `?` 行内展开（TnHelpTip），**不在输入框下方写说明**
- 表单形态以冻结原型为准（drawer/页面两栏）；`lock_on_edit` 字段用 disabled 置灰

## 用例
```vue
<TnForm :model="form" :fields="fields" :rules="rules">
  <template #name="{ model }"><el-input v-model="model.name" /></template>
  <template #footer><TnButton variant="primary">保存</TnButton></template>
</TnForm>
```

> 注：字段插槽内的控件应逐步换成 Tn 封装件；过渡期 el-input 仍 warn（第二批后收紧）。

## 登记
已登记（`registry/TnForm.yaml`）。
