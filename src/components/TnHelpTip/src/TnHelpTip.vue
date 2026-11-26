<script lang="ts" setup>
import { ref } from 'vue'

defineOptions({ name: 'TnHelpTip' })

defineProps({
  text: { type: String, default: '' }
})

const open = ref(false)
</script>

<template>
  <span class="tn-help">
    <span
      class="tn-help-i"
      :class="{ on: open }"
      role="button"
      tabindex="0"
      @click="open = !open"
      @keydown.enter="open = !open"
    >?</span>
    <span v-if="open" class="tn-help-txt"><slot>{{ text }}</slot></span>
  </span>
</template>

<style scoped lang="scss">
.tn-help { display: inline-flex; align-items: center; }
.tn-help-i {
  display: inline-flex;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: var(--tn-400);
  color: #fff;
  align-items: center;
  justify-content: center;
  font-size: 10px;
  margin-left: 5px;
  cursor: pointer;
  flex: none;
  user-select: none;
  &:hover,
  &.on { background: var(--tn-primary); }
}
.tn-help-txt {
  font-size: 12px;
  font-weight: 400;
  color: var(--tn-500);
  margin-left: 6px;
  line-height: 1.5;
}
</style>
