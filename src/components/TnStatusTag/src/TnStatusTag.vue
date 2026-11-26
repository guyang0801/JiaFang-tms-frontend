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
  closable: { type: Boolean, default: false },
  /** 纯文字形态：用于套餐等非状态元信息，避免与状态标签争夺语义色 */
  plain: { type: Boolean, default: false }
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
  <span v-if="plain" class="tn-status-tag-plain" v-bind="$attrs">
    <slot>{{ text }}</slot>
  </span>
  <ElTag
    v-else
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
  --el-tag-bg-color: var(--pill-ok-bg);
  --el-tag-border-color: var(--pill-ok-bd);
  --el-tag-text-color: var(--pill-ok-fg);
}
.tn-status-tag--warning {
  --el-tag-bg-color: var(--pill-warn-bg);
  --el-tag-border-color: var(--pill-warn-bd);
  --el-tag-text-color: var(--pill-warn-fg);
}
.tn-status-tag--danger {
  --el-tag-bg-color: var(--pill-err-bg);
  --el-tag-border-color: var(--pill-err-bd);
  --el-tag-text-color: var(--pill-err-fg);
}
.tn-status-tag--info {
  --el-tag-bg-color: var(--pill-info-bg);
  --el-tag-border-color: var(--pill-info-bd);
  --el-tag-text-color: var(--pill-info-fg);
}
.tn-status-tag--neutral {
  --el-tag-bg-color: var(--pill-mute-bg);
  --el-tag-border-color: var(--pill-mute-bd);
  --el-tag-text-color: var(--pill-mute-fg);
}
.tn-status-tag--primary {
  --el-tag-bg-color: var(--pill-info-bg);
  --el-tag-border-color: var(--pill-info-bd);
  --el-tag-text-color: var(--pill-info-fg);
}

.tn-status-tag-plain {
  color: var(--tn-600);
  font-family: var(--tn-font);
  font-size: var(--tn-fs-ctl);
  line-height: 1.4;
}
</style>
