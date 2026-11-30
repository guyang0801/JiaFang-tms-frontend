<template>
  <div class="home-welcome">欢迎来到宝奇平台</div>
</template>

<script lang="ts" setup>
defineOptions({ name: 'Index' })
</script>

<style lang="scss" scoped>
.home-welcome {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: calc(100vh - 140px);
  font-size: 28px;
  font-weight: 600;
  color: var(--el-text-color-primary);
}
</style>
