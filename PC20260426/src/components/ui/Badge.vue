<template>
  <div class="badge" :class="[type, size]">
    <span v-if="dot" class="badge-dot"></span>
    <slot />
  </div>
</template>

<script setup>
defineProps({
  type: { type: String, default: 'info' },
  size: { type: String, default: '' },
  dot: { type: Boolean, default: false }
})
</script>

<style scoped>
.badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: var(--radius-sm);
  font-size: 11px;
  font-weight: 600;
}
.badge-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}
.badge.success { background: rgba(48, 209, 88, 0.12); color: var(--status-green); }
.badge.warning { background: rgba(255, 159, 10, 0.12); color: var(--status-orange); }
.badge.danger { background: rgba(255, 69, 58, 0.12); color: var(--status-red); }
.badge.info { background: var(--accent-muted); color: var(--accent); }
.badge.primary { background: rgba(99, 102, 241, 0.12); color: #a78bfa; }
.badge.small { padding: 1px 6px; font-size: 10px; }
</style>
