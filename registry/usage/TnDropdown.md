# TnDropdown

> 本体：`<frontend-root>/src/components/TnDropdown/src/TnDropdown.vue`
> （ElDropdown + ElDropdownMenu + ElDropdownItem 封装，触发按钮为 TnButton）

## 何时用

操作列按钮收纳与轻量命令菜单：**操作列按钮 >4 个时，第 4 个按钮固定为「更多」，展开后至少 2 项**（2026-11-26 需求方规范）；其他需要下拉命令的场景。页面层禁手搓 `el-dropdown`（公共块铁律）。

## props

| prop | 类型 | 默认 | 说明 |
|---|---|---|---|
| label | string | `更多` | 触发按钮文案 |
| options | `{key,label,disabled?,danger?}[]` | `[]` | 菜单项；danger 项显示危险色（如删除） |
| trigger | string | `hover` | 触发方式：hover / click |
| disabled | boolean | `false` | 禁用 |

## 事件

| 事件 | 说明 |
|---|---|
| command(key) | 点击菜单项后回传 option.key，由页面分发动作 |

## 契约

- 操作列收纳规则：可见按钮 >4 个时，前 3 个直显（如 编辑/功能权限/数据权限），第 4 个为「更多」，展开项至少 2 个。
- 菜单项的命令语义（启停/删除等）由页面层分发；危险项（删除）用 `danger: true`，菜单内**恒为红字**（含 hover 态）。
- 菜单项上若挂契约门闩，页面在 TnDropdown 上用 `data-covers` 显式委派。

## 用例

```vue
<TnDropdown
  label="更多"
  :options="[
    { key: 'members', label: '成员' },
    { key: 'toggle', label: '停用' },
    { key: 'delete', label: '删除', danger: true }
  ]"
  data-covers="roleMembers,roleToggle,roleDelete"
  @command="(key) => onMoreAction(key, row)"
/>
```

## 登记

已登记（`registry/TnDropdown.yaml`）。
