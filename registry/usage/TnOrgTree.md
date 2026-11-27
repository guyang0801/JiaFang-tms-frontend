# TnOrgTree

> 本体：`<frontend-root>/src/components/TnOrgTree/src/TnOrgTree.vue`（ElTree 单选导航树封装）

## 何时用

左树右表页的左侧组织/部门导航树；需要按名称过滤、展开收起、点击节点联动右侧列表时使用。
授权勾选树请使用 `TnPermissionTree`；表单内选择父节点请使用 `TnTreeSelect`。

## props

| prop | 类型 | 默认 | 说明 |
|---|---|---|---|
| data | array | `[]` | 树数据（任意层级） |
| selectedKey | string/number/null | `null` | 当前选中节点 key；页面可用 `:selected-key` 传值 |
| nodeKey | string | `id` | 节点 key 字段 |
| labelKey | string | `name` | 节点名字段 |
| childrenKey | string | `children` | 子节点字段 |
| title | string | `组织导航` | 面板标题 |
| showSearch | boolean | `true` | 是否显示节点名称过滤框 |
| showToolbar | boolean | `true` | 是否显示展开/收起按钮 |
| defaultExpandAll | boolean | `true` | 初始展开全部 |
| emptyText | string | `暂无组织数据` | 空树提示 |

## slots

不暴露自定义节点插槽；节点展示统一为「名称 + 子节点数」。

## 事件

| 事件 | 说明 |
|---|---|
| update:selectedKey | 点击节点时回传节点 key |
| select / node-click | 点击节点时回传节点数据；页面用它联动右侧列表 |

## 方法

| 方法 | 说明 |
|---|---|
| setAllExpanded(expanded) | 展开或收起全部节点 |

## 用例

```vue
<TnOrgTree
  :data="orgTree"
  :selected-key="selectedNodeKey"
  title="组织导航"
  @update:selected-key="selectedNodeKey = $event"
  @node-click="loadRightList"
/>
```

## 契约

- 树面板只负责导航与过滤，不负责增删改节点操作。
- 选中态由页面显式传回 `selectedKey`，不用 `v-model` 混入业务契约字段。
- 权限勾选/多选场景不使用本组件，统一走 `TnPermissionTree`。

## 登记

已登记（`registry/TnOrgTree.yaml`）。
