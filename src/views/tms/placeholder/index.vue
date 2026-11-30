<template>
  <div class="flex items-center justify-center min-h-[60vh]">
    <el-empty :description="`「${title}」页面待开发：将按公共能力清单（四件套+示例）拼装落地`" />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'

defineOptions({ name: 'TmsPlaceholder' })

const route = useRoute()
const title = computed(() => String(route.meta?.title || '该功能'))
</script>
