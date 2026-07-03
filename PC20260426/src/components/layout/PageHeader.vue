<template>
  <div class="page-header">
    <div class="header-left">
      <h2>{{ title }}</h2>
      <span v-if="subtitle" class="subtitle">{{ subtitle }}</span>
    </div>
    <div class="header-right">
      <slot name="actions" />
    </div>
  </div>
</template>

<script setup>
defineProps({
  title: { type: String, required: true },
  subtitle: { type: String, default: '' }
})
</script>

<style scoped>
.page-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--sp-6);
}
.header-left {
  display: flex;
  align-items: baseline;
  gap: var(--sp-3);
}
.header-left h2 {
  font-family: var(--font-display);
  font-size: var(--text-xl);
  font-weight: 700;
  color: var(--text-primary);
  letter-spacing: 1px;
  text-transform: uppercase;
}
.subtitle {
  font-size: var(--text-sm);
  color: var(--text-tertiary);
}
.header-right {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
}
</style>
