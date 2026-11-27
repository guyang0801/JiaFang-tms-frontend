# TnUserPicker

> 本体：`<frontend-root>/src/components/TnUserPicker/src/TnUserPicker.vue`
> （块级组件：TnDrawer 抽屉壳 + 部门树 + 组合搜索（TnSearch 关键字 + TnQueryDrawer 高级）+ 表格多选 + TnPagination）

## 何时用

按角色/岗位等视角批量选人的抽屉选择器：角色成员批量添加、其他需要跨部门选用户的场景。
页面层禁再手搓用户选择弹窗（本组件收编自 `UserSelectDialogV2`，为已登记公共块）。

## props

| prop | 类型 | 默认 | 说明 |
|---|---|---|---|
| title | string | `选择用户` | 抽屉标题 |
| multiple | boolean | `true` | true 多选（表头复选框 + 跨页保留）；false 单选（radio） |
| deptId | number | — | 打开时的初始部门 |

## expose / 事件

| 成员 | 说明 |
|---|---|
| `open(selectedIds?, disabledIds?)` | 打开抽屉；selectedIds 预选高亮，disabledIds 禁选 |
| `selected(rows)` | 确认后触发，回传选中用户行（id/username/nickname/deptName/status） |

## 契约

- 选择器为右侧抽屉（960px）：左侧部门树点击即按部门筛选；搜索区为**组合搜索**（2026-11-26 需求方口径）——关键字框（TnSearch，`keyword` 参数，模糊匹配账号或姓名）+「高级搜索」按钮打开 TnQueryDrawer（姓名/手机号文本、岗位/状态枚举，操作符模式一字段一行）；已选条件以 tag 显示在关键字框下方，可单个移除。
- 高级条件映射：`nickname`/`mobile`/`postId`/`status` 经用户分页接口查询（S4 后端落点）；部门树仅做 `deptId` 单选筛选。
- 全选统一走**表格表头复选框**（无独立「全选本页」按钮），只作用于当前筛选页；跨页已勾选保留（`reserve-selection`）；「清空已选」清空全部已选。
- 顶部常显「已选 N 个 · 当前筛选 M 个」，N 为跨页累计已选，M 为当前筛选结果总数。
- 传入 `disabledIds` 的用户行禁选（如已挂该角色的成员）。
- 页面层二次确认（写明影响 N 个账号）用 `TnDialog + useConfirm`，不在本组件内处理。

## 用例

```vue
<TnUserPicker ref="userPickerRef" multiple @selected="handlePicked" />

const userPickerRef = ref()
function openPicker() {
  userPickerRef.value.open(alreadyInRoleIds)
}
function handlePicked(rows) {
  // rows: 选中用户行数组，页面层发起批量绑定并二次确认
}
```

## 登记

已登记（`registry/TnUserPicker.yaml`）。
