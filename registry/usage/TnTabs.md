# TnTabs 页签切换

- **kernel**：ElTabs（el-tabs 线型页签，tn 设计变量覆盖）
- **何时用**：一个管理页内多视图切换（如「操作日志与审计」单页三 Tab）；内容区由页面按 `modelValue` 自行渲染，本组件只承载页签头。
- **Props**
  - `modelValue: string` —— 当前激活页签 key（v-model）
  - `tabs: TnTabItem[]` —— `{ key, label, badge? }`
  - `switchable?: boolean` —— 默认 true；只读视图锁定时传 false
- **Events**：`update:modelValue(key)`、`change(key)`
- **门禁约定**：`data-gate` 由页面放在 `<TnTabs>` 元素上（整组页签=一个语义区）；页面契约令牌不进本组件。
- **登记缘由**：2026-11-27 操作日志与审计 S3 确认轮，需求方否决 TnButton 拼分段切换器（按钮≠页签交互），登记本件后页面禁用裸 el-tabs。
