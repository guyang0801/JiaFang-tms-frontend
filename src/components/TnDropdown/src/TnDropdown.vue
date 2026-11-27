<script lang="ts" setup>
// 下拉菜单公共块：操作列按钮 >4 个时第 4 个为「更多」（展开至少 2 项）等场景统一调用；
// 页面层禁手搓 el-dropdown（公共块铁律）。选项由页面注入，命令经 command 事件回传。
import { ElDropdown, ElDropdownMenu, ElDropdownItem } from 'element-plus'
import { TnButton } from '@/components/TnButton'

defineOptions({ name: 'TnDropdown' })

const props = defineProps({
  // 触发按钮文案，操作列默认「更多」
  label: { type: String, default: '更多' },
  // 选项：{ key, label, disabled?, danger? }
  options: { type: Array as any, default: () => [] },
  // 触发方式：hover / click
  trigger: { type: String, default: 'hover' },
  disabled: { type: Boolean, default: false }
})

const emit = defineEmits<{
  (e: 'command', key: string): void
}>()

function handleCommand(key: any) {
  emit('command', String(key))
}
</script>

<template>
  <ElDropdown class="tn-dropdown" :trigger="trigger" :disabled="disabled" @command="handleCommand">
    <TnButton variant="text" class="tn-dropdown__trigger">
      {{ label }}
    </TnButton>
    <template #dropdown>
      <ElDropdownMenu>
        <ElDropdownItem
          v-for="opt in options"
          :key="opt.key"
          :command="opt.key"
          :disabled="opt.disabled"
          :class="{ 'tn-dropdown__item--danger': opt.danger }"
          :style="opt.danger ? { color: 'var(--tn-danger)' } : undefined"
        >
          {{ opt.label }}
        </ElDropdownItem>
      </ElDropdownMenu>
    </template>
  </ElDropdown>
</template>

<style scoped lang="scss">
.tn-dropdown {
  vertical-align: middle;
}

.tn-dropdown__trigger {
  height: auto !important;
  padding: 0 !important;
}

.tn-dropdown__item--danger {
  color: var(--tn-danger);
}
</style>

<style lang="scss">
/* 菜单面板经 popper 传送门挂在 body 下，hover 态用全局规则保证生效；danger 项恒为红字 */
.tn-dropdown__item--danger:not(.is-disabled):hover {
  background: var(--tn-050);
  color: var(--tn-danger) !important;
}
</style>
