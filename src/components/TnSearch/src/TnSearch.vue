<script lang="ts" setup>
import { TnButton } from '@/components/TnButton'
import { TnInput } from '@/components/TnInput'
import { ref } from 'vue'

defineOptions({ name: 'TnSearch' })

const props = defineProps({
  // 关键字输入框占位文案
  keywordHint: { type: String, default: '支持名称、编码，多个关键字用逗号分隔' },
  // 已选高级条件：[{ label, value }]，以 tag 显示在关键字框下方
  conditions: { type: Array as any, default: () => [] },
  // 高级搜索按钮角标数量（默认取 conditions.length）
  advCount: { type: Number, default: undefined },
  // 是否显示「高级搜索」按钮；抽屉内简单搜索等场景可关闭（2026-11-26 需求方：成员抽屉搜索区用公共组件）
  showAdvanced: { type: Boolean, default: true }
})

const emit = defineEmits<{
  (e: 'search', keyword: string): void
  (e: 'advanced'): void
  (e: 'reset'): void
  (e: 'remove-condition', index: number): void
}>()

const keyword = ref('')

const badge = computed(() => props.advCount ?? props.conditions.length ?? 0)
</script>

<template>
  <div class="tn-search">
    <div class="tn-search-row">
      <div class="tn-search-field">
        <TnInput
          v-model="keyword"
          class="tn-search-kw"
          :placeholder="keywordHint"
          clearable
          @keyup.enter="emit('search', keyword)"
        >
          <template #prefix><span class="tn-search-ico">⌕</span></template>
        </TnInput>
      </div>
      <div class="tn-search-btns">
        <TnButton variant="soft" icon="ep:search" @click="emit('search', keyword)">搜索</TnButton>
        <TnButton v-if="showAdvanced" icon="ep:filter" @click="emit('advanced')">
          高级搜索<span v-if="badge" class="tn-adv-count">{{ badge }}</span>
        </TnButton>
        <TnButton @click="keyword=''; emit('reset')">重置</TnButton>
      </div>
    </div>
    <div v-if="conditions.length" class="tn-search-conds">
      <span
        v-for="(c, i) in conditions"
        :key="i"
        class="tn-cond-tag"
      >
        {{ c.label || c }}<span class="tn-cond-x" @click="emit('remove-condition', Number(i))">×</span>
      </span>
    </div>
    <slot />
  </div>
</template>

<style scoped lang="scss">
.tn-search { font-family: var(--tn-font); }
/* 一行内：关键字框吃掉剩余宽度，按钮组不吃缩，按钮永远留在同一行（DESIGN §四 查询区） */
.tn-search-row { display: flex; align-items: center; gap: 12px; flex-wrap: nowrap; }
.tn-search-field { flex: 1 1 auto; min-width: 240px; }
.tn-search-kw { width: 100%; }
.tn-search-btns { display: flex; align-items: center; gap: 8px; flex: 0 0 auto; }
.tn-search-ico { color: var(--tn-500); font-size: 15px; }
.tn-adv-count {
  display: inline-block; min-width: 16px; height: 16px; line-height: 16px; text-align: center;
  background: var(--tn-danger); color: #fff; border-radius: 8px; font-size: 10px;
  margin-left: 5px; padding: 0 4px;
}
.tn-search-conds { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 8px; }
.tn-cond-tag {
  font-size: 12px; color: var(--tn-primary); background: #ecf3fc;
  border: 1px solid #c4d9f2; border-radius: 4px; padding: 2px 8px;
}
.tn-cond-x { margin-left: 6px; cursor: pointer; color: var(--tn-500); }
.tn-cond-x:hover { color: var(--tn-danger); }
</style>
