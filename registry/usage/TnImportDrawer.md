# TnImportDrawer

导入 + 任务中心单抽屉：六段固定结构由组件渲染，页面只注入业务文案、列定义、校验规则与提交逻辑。

```vue
<TnImportDrawer
  ref="importRef"
  title="导入租户"
  :template-columns="columns"
  :validation-rules="rules"
  :submit-import="submitImport"
  :download-task="downloadTask"
/>
```

`open('import' | 'task')` 打开指定 Tab；`addTask(task)` 写入任务中心。导入实现由页面通过 `submitImport` 注入，任务下载由 `downloadTask` 注入。

## 动线约定

- 首屏固定「下载模板 / 选择文件」双按钮，上传动作不埋在长说明下面
- 校验规则表默认折叠，只显示「校验规则（N 项）」摘要
- 「开始导入」固定在抽屉 footer，未选文件时禁用
- 任务中心成功任务提供「下载」动作，不再只显示「任务中心可下载」文本
- 任务号超长时中间省略，悬停显示完整值
