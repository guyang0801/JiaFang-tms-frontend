# useConfirm

二次确认公共能力 `ui.confirm` 的方法层：统一 `visible/title/text/danger/loading/action` 状态机与执行器，弹窗视图仍由登记件 `TnDialog` 承担。页面不再逐页重复写这六件套。

```ts
const { confirmState, confirmLoading, askConfirm, closeConfirm, runConfirm } = useConfirm()

// 危险动作默认 danger=true，确定键默认「确定」
askConfirm('删除租户', '删除后不可恢复', async () => {
  await TenantApi.deleteTenant(row.id)
  await reload()
})
```

模板固定组合（页面只做调用拼装）：

```vue
<TnDialog
  v-model="confirmState.visible"
  :title="confirmState.title"
  :danger="confirmState.danger"
  :ok-text="confirmState.okText"
  :loading="confirmLoading"
  @close="closeConfirm"
  @confirm="runConfirm"
>
  {{ confirmState.text }}
</TnDialog>
```

## 纪律

- 二次确认必须走本 hook，禁止页面自造 `confirmVisible` 状态机。
- 状态机在 `useConfirm`，弹窗用 `TnDialog`，两者都已在 `capabilities.yaml` 登记为 `ui.confirm` 的 provider。
- 请求失败保持弹窗打开供重试或取消；请求层统一提示，hook 不重复弹 message。
