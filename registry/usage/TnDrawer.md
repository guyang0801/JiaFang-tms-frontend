# TnDrawer 用法

> 本体：`<frontend-root>/src/components/TnDrawer/src/TnDrawer.vue`（ElDrawer 薄封装）

## 何时用
右侧抽屉承载表单/行项目编辑，替代页面层裸写 `el-drawer`。**脏检查场景必须传 `before-close`**（行为契约：未保存关闭二次确认）。

## props
| prop | 类型 | 默认 | 说明 |
|---|---|---|---|
| modelValue | boolean | false | v-model 显隐 |
| title | string | '' | 标题 |
| size | string/number | 500px | 宽度档位 400/500/720/960/1000 |
| direction | string | rtl | 方向 |
| appendToBody | boolean | true | 传送门壳（配合 ts-overlay） |
| destroyOnClose | boolean | false | 关闭销毁 |
| beforeClose | function | — | 关闭前钩子（脏检查） |

## 插槽
`default` / `header` / `footer`

## 契约
- 视觉由 `theme-<project>.scss` 在 `[data-recipe]` 作用域承载，组件只做外壳。
- 抽屉层级 `--z-drawer 9999`，不用自造遮罩（签名 F15/F16）。

## 用例
```vue
<TnDrawer v-model="visible" title="编辑" :before-close="handleBeforeClose">
  ...<template #footer><TnButton variant="primary" @click="submit">确 定</TnButton></template>
</TnDrawer>
```

## 登记
已登记（`registry/TnDrawer.yaml`）。
