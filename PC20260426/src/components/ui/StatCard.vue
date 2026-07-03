<template>
  <div class="stat-card" :class="{ interactive }">
    <div class="stat-icon" :style="{ background: iconBg }">
      <el-icon :size="20" :color="iconColor">
        <component :is="icon" />
      </el-icon>
    </div>
    <div class="stat-content">
      <span class="stat-label">{{ label }}</span>
      <span class="stat-value">{{ value }}</span>
      <span v-if="trend" class="stat-trend" :class="trendDirection">
        {{ trend }}
      </span>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { t, locale } from '../../i18n'

const props = defineProps({
  icon: { type: [Object, Function], required: true },
  label: { type: String, required: true },
  value: { type: [String, Number], required: true },
  trend: { type: String, default: '' },
  color: { type: String, default: 'blue' },
  interactive: { type: Boolean, default: true }
})

const colorMap = {
  blue: { bg: 'rgba(74, 158, 255, 0.12)', icon: '#4a9eff' },
  green: { bg: 'rgba(48, 209, 88, 0.12)', icon: '#30D158' },
  orange: { bg: 'rgba(255, 159, 10, 0.12)', icon: '#FF9F0A' },
  red: { bg: 'rgba(255, 69, 58, 0.12)', icon: '#FF453A' }
}

const iconBg = computed(() => colorMap[props.color]?.bg || colorMap.blue.bg)
const iconColor = computed(() => colorMap[props.color]?.icon || colorMap.blue.icon)

const trendDirection = computed(() => {
  if (!props.trend) return ''
  return props.trend.startsWith('+') ? 'up' : props.trend.startsWith('-') ? 'down' : ''
})
</script>

<style scoped>
.stat-card {
  display: flex;
  align-items: center;
  gap: var(--sp-4);
  padding: var(--sp-5);
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  transition: var(--duration-normal) var(--ease-out);
}

.stat-card.interactive:hover {
  border-color: var(--border-hover);
  transform: translateY(-1px);
}

.stat-icon {
  width: 44px;
  height: 44px;
  border-radius: var(--radius-md);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.stat-content {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.stat-label {
  font-size: var(--text-xs);
  color: var(--text-tertiary);
  font-weight: 500;
}

.stat-value {
  font-size: var(--text-2xl);
  font-weight: 700;
  color: var(--text-primary);
  line-height: 1.2;
}

.stat-trend {
  font-size: var(--text-xs);
  font-weight: 600;
}

.stat-trend.up {
  color: var(--status-green);
}

.stat-trend.down {
  color: var(--status-red);
}
</style>
