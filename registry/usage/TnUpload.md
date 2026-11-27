# TnUpload · 文件/图片上传

> 内核：`UploadFile`（芋道全局上传件，走 infra 文件服务）。Tn 薄封装只做皮肤与口径归一，组件内部不写业务字段。

## 何时用

- 表单里的文件/图片上传（附件、证照、logo 等），一律调用 `TnUpload`，禁止页面直写 `el-upload` 或裸用 `UploadFile`。
- 详情/只读展示已上传文件：传 `disabled`，渲染只读文件清单（含下载链接），不再手搓裸 `<a>`。

## 基本用法

```vue
<script setup>
import { TnUpload } from '@/components/TnUpload'
const licenseUrl = ref('')
</script>

<template>
  <!-- 单文件（limit=1）：回写 string -->
  <TnUpload v-model="licenseUrl" :limit="1" :file-type="['png', 'jpg', 'jpeg', 'pdf']" />

  <!-- 多文件：回写 string[] -->
  <TnUpload v-model="fileUrls" :limit="5" :file-type="[]" />

  <!-- 只读（详情抽屉） -->
  <TnUpload v-model="detail.licenseUrl" :limit="1" disabled :is-show-tip="false" />
</template>
```

## Props

| prop | 类型 | 缺省 | 说明 |
|---|---|---|---|
| modelValue | `string \| string[]` | 必填 | 上传结果；`limit=1` 或入参为 string 时回写逗号串，否则回写数组 |
| fileType | `string[]` | `['doc','xls','ppt','txt','pdf']` | 扩展名白名单，空数组不限制 |
| fileSize | `number` | `5` | 单文件大小上限（MB） |
| limit | `number` | `5` | 数量上限 |
| drag | `boolean` | `false` | 拖拽上传 |
| disabled | `boolean` | `false` | 只读模式：仅展示文件清单与下载链接 |
| isShowTip | `boolean` | `true` | 大小/格式提示 |
| directory | `string` | — | 上传目录 |
| width | `string` | `'100%'` | 容器宽度 |

## 事件

| 事件 | 载荷 | 说明 |
|---|---|---|
| update:modelValue | `string \| string[]` | 上传成功/移除后回写 |

## 纪律

- 页面层禁裸 `el-upload` / 裸 `UploadFile`（prototype_gate 第②层口径：未登记来源）。
- 上传地址/鉴权归 `useUpload`（infra 文件服务），页面不自行拼接口。
