# useExportTask

异步导出任务方法层：统一任务条目、轮询、状态归一与下载。

```ts
const { tasks, submitExport, downloadTask } = useExportTask({
  submit: TenantApi.createExportTask,
  query: TenantApi.getExportTask,
  download: TenantApi.downloadExportTask
})
await submitExport(queryParams, '租户列表.xlsx')
```

页面把任务交给 `TnImportDrawer.addTask()` 展示，不再自行构造假任务。
