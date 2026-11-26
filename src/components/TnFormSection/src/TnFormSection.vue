<script lang="ts" setup>
defineOptions({ name: 'TnFormSection' })

defineProps<{
  title: string
  description?: string
  index?: string | number
  span?: number
}>()
</script>

<template>
  <section class="tn-form-section">
    <header class="tn-form-section-head">
      <div class="tn-form-section-heading">
        <span v-if="index" class="tn-form-section-index">{{ index }}</span>
        <div class="tn-form-section-heading-text">
          <h4 class="tn-form-section-title">{{ title }}</h4>
          <p v-if="description" class="tn-form-section-desc">{{ description }}</p>
        </div>
      </div>
      <slot name="extra" />
    </header>
    <div class="tn-form-section-body">
      <slot />
    </div>
  </section>
</template>

<style scoped lang="scss">
.tn-form-section {
  margin: 0 0 16px;
  overflow: hidden;
  border: 1px solid var(--tn-200);
  border-radius: var(--tn-radius-md);
  background: var(--tn-0);

  &:last-child {
    margin-bottom: 0;
  }
}

.tn-form-section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 13px 18px;
  border-bottom: 1px solid var(--tn-200);
  background: var(--tn-050);
}

.tn-form-section-heading {
  display: flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}

.tn-form-section-index {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: var(--pill-info-bg);
  color: var(--tn-primary);
  font-size: var(--fs-mini);
  font-weight: 700;
  flex: none;
}

.tn-form-section-heading-text {
  min-width: 0;
}

.tn-form-section-title {
  margin: 0;
  color: var(--tn-900);
  font-size: var(--fs-body);
  font-weight: 600;
  line-height: 1.4;
}

.tn-form-section-desc {
  margin: 2px 0 0;
  color: var(--tn-600);
  font-size: var(--fs-aux);
  line-height: 1.5;
}

.tn-form-section-body {
  padding: 18px;
  min-width: 0;
}
</style>
