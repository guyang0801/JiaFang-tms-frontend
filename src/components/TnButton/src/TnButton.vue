<script lang="ts" setup>
import { ElButton } from 'element-plus'
import { computed } from 'vue'

defineOptions({ name: 'TnButton' })

const props = defineProps({
  // primary(渐变主) | soft(主色浅底次强调) | default(白底描边) | danger(浅红描边) | text(文字链接) | text-danger(危险文字)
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
  if (props.variant === 'text-danger') return 'danger'
  if (props.variant === 'danger') return 'danger'
  return 'default'
})
const elPlain = computed(() => props.variant === 'danger')
const elText = computed(() => props.variant === 'text' || props.variant === 'text-danger')
</script>

<template>
  <ElButton
    class="tn-button"
    :class="`tn-button--${variant}`"
    :type="elType"
    :plain="elPlain"
    :text="elText"
    :size="size"
    :disabled="disabled"
    :loading="loading"
    :round="round"
    :circle="circle"
    :native-type="nativeType"
    v-bind="$attrs"
    @click="emit('click', $event)"
  >
    <!-- 字符串图标（ep:plus 等）交给全局 Icon 渲染：直接透给 el-button 的 icon 会留下空 <i>，
         把文字顶偏（左右不居中），这是登录页 S6 之后的第二次同类回归 -->
    <Icon v-if="icon" :icon="icon" :size="14" class="tn-btn-ico" />
    <slot />
  </ElButton>
</template>

<style scoped lang="scss">
/* 提高特异性，压住 Element Plus 的 .el-button 默认盒模型：文字恒居中（左右 + 上下） */
.el-button.tn-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: var(--tn-btn-h);
  padding: 0 14px;
  border-radius: var(--tn-radius-sm);
  font-family: var(--tn-font);
  font-size: var(--tn-fs-ctl);
  line-height: 1;
  vertical-align: middle;

  > span {
    display: inline-flex;
    align-items: center;
    line-height: 1;
  }
}
.el-button.tn-button--text {
  height: 26px;
  padding: 0 6px;
}
.tn-btn-ico {
  margin-right: 6px;
}
.el-button.tn-button--primary {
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
.el-button.tn-button--soft {
  color: var(--tn-primary) !important;
  border-color: var(--pill-info-bd) !important;
  background: var(--pill-info-bg) !important;
  &:hover,
  &:focus {
    color: var(--tn-primary-hover) !important;
    border-color: var(--tn-primary) !important;
    background: var(--pill-info-bg) !important;
  }
}
.el-button.tn-button--danger {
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
.el-button.tn-button--text {
  color: var(--tn-primary) !important;
}
.el-button.tn-button--text-danger {
  height: 26px;
  padding: 0 6px;
  color: var(--tn-danger) !important;

  &:hover,
  &:focus {
    color: var(--tn-danger) !important;
  }
}
</style>
