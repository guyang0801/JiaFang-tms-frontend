# TnDialog 用法

> 本体：`<frontend-root>/src/components/TnDialog/src/TnDialog.vue`（ElDialog 薄封装）

## 何时用
确认弹窗/小型模态（如 R11 导出确认、删除确认），替代页面层裸写 `el-dialog`。禁自造遮罩（签名 F15）。

## props
| prop | 类型 | 默认 | 说明 |
|---|---|---|---|
| modelValue | boolean | false | v-model 显隐 |
| title | string | '' | 标题 |
| width | string/number | 440px | 宽度 |
| appendToBody | boolean | true | 传送门 |
| closeOnClickModal | boolean | true | 点遮罩关闭 |
| beforeClose | function | — | 关闭前钩子 |

## 插槽
`default` / `header` / `footer`

## 用例
```vue
<TnDialog v-model="visible" title="导出确认" width="440px">
  ...<template #footer><TnButton variant="primary" @click="confirm">确认</TnButton></template>
</TnDialog>
```

## 登记
已登记（`registry/TnDialog.yaml`）。
