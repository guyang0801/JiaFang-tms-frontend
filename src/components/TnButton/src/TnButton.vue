<script lang="ts" setup>
import { ElButton } from 'element-plus'
import { computed } from 'vue'

defineOptions({ name: 'TnButton' })

const props = defineProps({
  // primary(渐变主) | default(白底描边) | danger(浅红描边) | text(文字链接)
  variant: { type: String, default: 'default' },
  size: { type: String as any, default: undefined },
  icon: { type: String, default: undefined },
  disabled: { type: Boolean, default: false },
  loading: { type: Boolean, default: false },
  round: { type: Boolean, default: false },
  circle: { type: Boolean, default: false },
  nativeType: { type: String as any, default: undefined }
})

const emit = defineEmits<{ (e: 'click', evt: MouseEvent): void }>()

const elType = computed(() => {
  if (props.variant === 'primary') return 'primary'
  if (props.variant === 'text') return 'primary'
  if (props.variant === 'danger') return 'danger'
  return 'default'
})
const elPlain = computed(() => props.variant === 'danger')
const elText = computed(() => props.variant === 'text')
</script>

<template>
  <ElButton
    class="tn-button"
    :class="`tn-button--${variant}`"
    :type="elType"
    :plain="elPlain"
    :text="elText"
    :size="size"
    :icon="icon"
    :disabled="disabled"
    :loading="loading"
    :round="round"
    :circle="circle"
    :native-type="nativeType"
    v-bind="$attrs"
    @click="emit('click', $event)"
  >
    <slot />
  </ElButton>
</template>

<style scoped lang="scss">
.tn-button {
  font-family: var(--tn-font);
  font-size: var(--tn-fs-ctl);
  height: var(--tn-h-ctl);
}
.tn-button--primary {
  background: var(--tn-grad-brand) !important;
  border-color: transparent !important;
  color: #fff !important;
  &:hover,
  &:focus {
    background: var(--tn-grad-brand) !important;
    border-color: transparent !important;
    filter: brightness(1.08);
  }
}
.tn-button--danger {
  color: var(--tn-danger) !important;
  border-color: #f2c6ca !important;
  background: #fdf3f3 !important;
  &:hover,
  &:focus {
    color: var(--tn-danger) !important;
    border-color: var(--tn-danger) !important;
    background: #fdf3f3 !important;
  }
}
.tn-button--text {
  color: var(--tn-primary) !important;
}
</style>
