<template>
  <span class="status-badge" :class="[status]" @click="emit('click', status)">
    <span class="status-dot"></span>
    <slot>{{ label }}</slot>
  </span>
</template>

<script setup>
import { computed } from 'vue'
import { t, locale } from '../../i18n'

const props = defineProps({
  status: { type: String, required: true },
  type: { type: String, default: 'vehicle' }
})

const emit = defineEmits(['click'])

const label = computed(() => t('status.' + props.status) || props.status)
</script>

<style scoped>
.status-badge {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 10px;
  border-radius: var(--radius-sm);
  font-size: var(--text-xs);
  font-weight: 600;
}
.status-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: currentColor;
}
.status-badge.standby, .status-badge.online, .status-badge.active, .status-badge.completed {
  background: rgba(48, 209, 88, 0.12);
  color: var(--status-green);
}
.status-badge.delivery, .status-badge.executing, .status-badge.confirmed {
  background: var(--accent-muted);
  color: var(--accent);
}
.status-badge.charging, .status-badge.pending {
  background: rgba(255, 159, 10, 0.12);
  color: var(--status-orange);
}
.status-badge.fault, .status-badge.offline, .status-badge.disabled, .status-badge.cancelled {
  background: rgba(255, 69, 58, 0.12);
  color: var(--status-red);
}
</style>
