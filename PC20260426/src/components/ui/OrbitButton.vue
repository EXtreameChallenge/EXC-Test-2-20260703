<template>
  <el-button
    :type="elementType"
    :size="size"
    :class="buttonClasses"
    v-bind="$attrs"
    @click="handleClick"
  >
    <slot></slot>
  </el-button>
</template>

<script setup>
import { computed } from 'vue'
import { t, locale } from '../../i18n'

const props = defineProps({
  type: {
    type: String,
    default: 'primary',
    validator: v => ['primary', 'secondary', 'ghost', 'danger'].includes(v)
  },
  size: {
    type: String,
    default: 'default',
    validator: v => ['small', 'default', 'large'].includes(v)
  },
  glow: Boolean,
  loading: Boolean
})

const emit = defineEmits(['click'])

const elementType = computed(() => {
  if (props.type === 'ghost') return 'default'
  if (props.type === 'danger') return 'danger'
  return 'primary'
})

const buttonClasses = computed(() => ({
  'orbit-btn': true,
  [`orbit-btn--${props.type}`]: true,
  'orbit-btn--glow': props.glow,
  'orbit-btn--loading': props.loading
}))

function handleClick(e) {
  if (props.loading) return
  emit('click', e)
}
</script>

<style scoped>
.orbit-btn {
  position: relative;
  overflow: hidden;
  transition: var(--duration-normal) var(--ease-out);
}

.orbit-btn--primary {
  background: var(--accent) !important;
  border: none !important;
  color: white !important;
  font-weight: 500;
  box-shadow: 0 4px 16px rgba(74, 158, 255, 0.3);
}

.orbit-btn--primary:hover {
  background: var(--accent-hover) !important;
  transform: translateY(-1px);
  box-shadow: 0 6px 20px rgba(74, 158, 255, 0.4);
}

.orbit-btn--primary:active {
  transform: scale(0.97) !important;
}

.orbit-btn--secondary {
  background: var(--bg-card) !important;
  border: 1px solid var(--border) !important;
  color: var(--text-primary) !important;
}

.orbit-btn--secondary:hover {
  background: var(--bg-overlay) !important;
  border-color: var(--border-hover) !important;
}

.orbit-btn--ghost {
  background: transparent !important;
  border: 1px solid var(--border) !important;
  color: var(--text-secondary) !important;
}

.orbit-btn--ghost:hover {
  background: var(--bg-raised) !important;
  color: var(--text-primary) !important;
}

.orbit-btn--danger {
  background: var(--status-red) !important;
  border: none !important;
  color: white !important;
}

.orbit-btn--loading {
  opacity: 0.8;
  cursor: wait;
}
</style>
