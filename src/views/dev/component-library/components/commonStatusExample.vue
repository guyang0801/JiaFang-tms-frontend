<script lang="ts" setup>
import { ref } from 'vue'
import { TnSelect } from '@/components/TnSelect'
import { TnStatusTag } from '@/components/TnStatusTag'
import { commonStatusMetaOf, commonStatusOptions } from '@/constants/commonStatus'

defineOptions({ name: 'CommonStatusExample' })

const status = ref(0)
const samples = [0, 1, 9, undefined]
</script>

<template>
  <div class="example-block">
    <p class="example-tip">启用/停用选项与标签由 commonStatus 统一供源，页面不手写映射。</p>
    <TnSelect v-model="status" :options="commonStatusOptions" placeholder="请选择状态" />
    <div class="example-tags">
      <TnStatusTag
        v-for="s in samples"
        :key="String(s)"
        :tone="commonStatusMetaOf(s).tone"
        :text="`${s ?? '空值'} → ${commonStatusMetaOf(s).label}`"
      />
    </div>
  </div>
</template>

<style scoped>
.example-block {
  padding: 12px;
}
.example-tip {
  margin: 0 0 12px;
  color: var(--tn-text-secondary, #64748b);
  font-size: 13px;
}
.example-tags {
  display: flex;
  gap: 8px;
  margin-top: 12px;
}
</style>
