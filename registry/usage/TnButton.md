# TnButton 用法

> 组件本体：`<frontend-root>/src/components/TnButton/src/TnButton.vue`
> 四件套：本体 + 本文 + `TnButton.yaml` + `example/TnComponentsExample.vue`

## 何时用
列表卡头操作区、抽屉底部按钮栏、表单提交——凡是需要规范按钮的地方，页面层禁直接用 `el-button`（门禁 `tn` 范式会拦）。

## props

| prop | 类型 | 默认 | 说明 |
|---|---|---|---|
| variant | `primary\|soft\|default\|danger\|text` | `default` | primary=蓝绿渐变主按钮（一屏唯一）；soft=主色浅底次强调；danger=浅红描边；text=文字链接 |
| size | EP ComponentSize | — | 透传 ElButton |
| icon | string | — | Element Plus 图标名 |
| disabled | boolean | false | 禁用 |
| loading | boolean | false | 加载中 |

## 契约

- primary 背景恒为 `--tn-grad-brand` 渐变，hover 只 `brightness(1.08)` 提亮，**禁止掉色**
- 一个视图内 primary **唯一**，恒在操作区最左；搜索等次主操作使用 `soft`，不抢渐变主按钮
- danger 用于批量删除等危险动作；text 用于表格操作列，停用等可逆动作不用危险色

## 典型用例

```vue
<TnButton variant="primary" icon="ep:plus" @click="openCreate">新增</TnButton>
<TnButton icon="ep:upload">导入</TnButton>
<TnButton variant="danger" icon="ep:delete">批量删除</TnButton>
```

## 门禁登记
已登记（`registry/TnButton.yaml`），页面 import `@/components/TnButton` 放行。
