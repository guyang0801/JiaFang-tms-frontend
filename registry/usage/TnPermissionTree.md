# TnPermissionTree

> 本体：`<frontend-root>/src/components/TnPermissionTree/src/TnPermissionTree.vue`（ElTree checkbox 封装）

## 何时用

权限/组织勾选树：角色菜单权限（目录→菜单→按钮三级树，按钮为树节点）、数据权限「指定部门」组织树等。
页面层禁手搓 `el-tree` / `el-tree-select` 做勾选授权（公共块铁律）。

## props

| prop | 类型 | 默认 | 说明 |
|---|---|---|---|
| modelValue | (string/number)[] | `[]` | v-model：已勾选 key + 半选父级 key（即提交后端的完整 menuIds / dataScopeDeptIds） |
| data | array | `[]` | 树数据（任意层级） |
| nodeKey | string | `id` | 节点 key 字段 |
| labelKey | string | `name` | 节点名字段 |
| childrenKey | string | `children` | 子节点字段 |
| readonly | boolean | `false` | 只读（详情页查看：隐藏工具行、禁用勾选） |
| showToolbar | boolean | `true` | 工具行：全选 / 全不选 / 展开全部 / 收起全部 |
| defaultExpandAll | boolean | `false` | 初始展开全部 |
| emptyText | string | `暂无权限数据` | 空树提示 |

## 事件

| 事件 | 说明 |
|---|---|
| update:modelValue / change | 勾选变化时回传 `getCheckedKeys() + getHalfCheckedKeys()`（半选父级一并提交） |

## 契约

- 勾父自动带子孙；取消部分子节点时父呈**半选态**，半选父级 key 并入 modelValue 一并提交（对齐芋道 menuIds 口径）。
- 初始回显：只把「叶子全部已选」的节点交给树做初始勾选，半选父级由树自动计算——避免半选父级按全选级联误勾未授权子节点。
- 详情只读统一走 `readonly`，不另做样式或隐藏树。
- 一个都不勾时由页面提示管理员（树本身不拦），保存失败提示由页面层处理。

## 用例

```vue
<TnPermissionTree v-model="menuIds" :data="menuTree" />
<TnPermissionTree v-model="dataScopeDeptIds" :data="deptTree" :show-toolbar="false" />
<TnPermissionTree :model-value="menuIds" :data="menuTree" readonly />
```

## 登记

已登记（`registry/TnPermissionTree.yaml`）。
