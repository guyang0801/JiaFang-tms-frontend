<script lang="ts" setup>
import { ElTag } from 'element-plus'
import { computed } from 'vue'

defineOptions({ name: 'TnStatusTag' })

const props = defineProps({
  // 语义档位：success | warning | danger | info | neutral | primary（任务中心"处理中"态）
  tone: { type: String, default: 'neutral' },
  text: { type: String, default: '' },
  size: { type: String as any, default: 'small' },
  effect: { type: String as any, default: 'light' },
  closable: { type: Boolean, default: false }
})

const elType = computed((): any => {
  const map: Record<string, string> = {
    success: 'success',
    warning: 'warning',
    danger: 'danger',
    info: 'info',
    neutral: 'info',
    primary: 'primary' // 任务中心"处理中"态（statusMeta.tag='primary'）
  }
  return map[props.tone] || 'info'
})
</script>

<template>
  <ElTag
    class="tn-status-tag"
    :class="`tn-status-tag--${tone}`"
    :type="elType"
    :size="size"
    :effect="effect"
    :closable="closable"
    v-bind="$attrs"
  >
    <slot>{{ text }}</slot>
  </ElTag>
</template>

<style scoped lang="scss">
.tn-status-tag {
  font-family: var(--tn-font);
  font-size: var(--tn-fs-ctl);
}
.tn-status-tag--success {
  --el-tag-bg-color: #e7f6ed;
  --el-tag-border-color: #b7e5d7;
  --el-tag-text-color: var(--tn-ok);
}
.tn-status-tag--warning {
  --el-tag-bg-color: #fdf3e2;
  --el-tag-border-color: #f2d9a8;
  --el-tag-text-color: var(--tn-warn);
}
.tn-status-tag--danger {
  --el-tag-bg-color: #fdf0f1;
  --el-tag-border-color: #f2c6ca;
  --el-tag-text-color: var(--tn-danger);
}
.tn-status-tag--info {
  --el-tag-bg-color: #ecf3fc;
  --el-tag-border-color: #c4d9f2;
  --el-tag-text-color: var(--tn-info);
}
.tn-status-tag--neutral {
  --el-tag-bg-color: var(--tn-100);
  --el-tag-border-color: var(--tn-300);
  --el-tag-text-color: var(--tn-600);
}
.tn-status-tag--primary {
  --el-tag-bg-color: #ecf3fc;
  --el-tag-border-color: #c4d9f2;
  --el-tag-text-color: var(--tn-primary);
}
</style>
