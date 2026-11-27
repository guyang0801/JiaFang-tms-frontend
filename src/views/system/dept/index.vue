<script lang="ts" setup>
// 部门管理入口已切换为「组织管理」原型（左树右表，口径：产品需求-组织管理 V2.0）。
// 后端菜单「部门管理」的组件路径仍是 system/dept/index，故本文件作为兼容壳
// 直接渲染组织管理页面；旧芋道部门实现见 git 历史（提交 4ed4926 及之前），
// components/DeptSelect.vue、DeptTreeSelect.vue 仍被薪资/考勤/员工等页面引用，原样保留。
import Organization from '@/views/system/organization/index.vue'

defineOptions({ name: 'SystemDept' })
</script>

<template>
  <Organization />
</template>
