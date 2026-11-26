<script lang="ts" setup>
import { TnFormSection } from '@/components/TnFormSection'

defineOptions({ name: 'TnFormSectionExample' })
</script>

<template>
  <TnFormSection title="基本信息" description="租户身份、套餐与联系人" index="01">
    <p style="margin: 0">分组内容由页面通过默认插槽注入。</p>
  </TnFormSection>
</template>
