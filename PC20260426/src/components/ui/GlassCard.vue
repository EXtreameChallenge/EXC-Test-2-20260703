<template>
  <div
    class="glass-card"
    :class="{ interactive, 'has-status-bar': statusBar, 'no-padding': noPadding }"
    v-motion
    :initial="{ opacity: 0, y: 20 }"
    :enter="{ opacity: 1, y: 0, transition: { duration: 400, easing: [0.16, 1, 0.3, 1] } }"
  >
    <div v-if="statusBar" class="status-bar" :class="statusBar"></div>

    <div v-if="$slots.header || title" class="card-header">
      <slot name="header">
        <div class="header-text">
          <h3 v-if="title" class="card-title">{{ title }}</h3>
          <p v-if="subtitle" class="card-subtitle">{{ subtitle }}</p>
        </div>
      </slot>
      <div class="header-actions">
        <slot name="header-actions"></slot>
      </div>
    </div>

    <div class="card-body" :class="{ 'no-padding': noPadding }">
      <slot></slot>
    </div>

    <div v-if="$slots.footer" class="card-footer">
      <slot name="footer"></slot>
    </div>
  </div>
</template>

<script setup>
defineProps({
  title: String,
  subtitle: String,
  statusBar: {
    type: String,
    validator: v => ['success', 'warning', 'danger', 'info', 'accent', ''].includes(v),
    default: ''
  },
  interactive: {
    type: Boolean,
    default: false
  },
  noPadding: {
    type: Boolean,
    default: false
  }
})
</script>

<style scoped>
.glass-card {
  position: relative;
  background: var(--bg-card);
  backdrop-filter: blur(var(--blur)) saturate(1.2);
  -webkit-backdrop-filter: blur(var(--blur)) saturate(1.2);
  border: 1px solid var(--border);
  border-radius: var(--radius-lg);
  overflow: hidden;
  transition: all var(--duration-normal) var(--ease-out);
}

.glass-card.interactive:hover {
  transform: translateY(-3px);
  border-color: var(--border-hover);
  box-shadow: 0 8px 32px rgba(0, 212, 255, 0.12), 0 0 0 1px rgba(0, 212, 255, 0.08);
}

.glass-card.interactive:active {
  transform: translateY(-1px) scale(0.995);
}

/* Status bar */
.status-bar {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  border-radius: var(--radius-lg) var(--radius-lg) 0 0;
  z-index: 2;
}

.status-bar.success { background: var(--status-green); box-shadow: 0 0 12px rgba(0, 255, 136, 0.4); }
.status-bar.warning { background: var(--status-orange); box-shadow: 0 0 12px rgba(255, 149, 0, 0.4); }
.status-bar.danger { background: var(--status-red); box-shadow: 0 0 12px rgba(255, 59, 92, 0.4); }
.status-bar.info { background: var(--accent); box-shadow: 0 0 12px rgba(0, 212, 255, 0.4); }
.status-bar.accent { background: var(--accent); box-shadow: 0 0 12px rgba(0, 212, 255, 0.4); }

/* Header */
.card-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: var(--sp-5) var(--sp-6) var(--sp-4);
  border-bottom: 1px solid var(--border);
}

.header-text {
  flex: 1;
  min-width: 0;
}

.card-title {
  font-family: var(--font-display);
  font-size: var(--text-lg);
  font-weight: 600;
  color: var(--text-primary);
  line-height: var(--leading-tight);
  margin: 0;
  letter-spacing: 0.5px;
}

.card-subtitle {
  font-size: var(--text-sm);
  color: var(--text-tertiary);
  margin: var(--sp-1) 0 0;
  line-height: var(--leading-normal);
}

.header-actions {
  display: flex;
  gap: var(--sp-2);
  flex-shrink: 0;
  align-items: center;
}

/* Body */
.card-body {
  padding: var(--sp-6);
  position: relative;
}

.card-body.no-padding {
  padding: 0;
}

/* Footer */
.card-footer {
  padding: var(--sp-4) var(--sp-6);
  border-top: 1px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--sp-4);
}
</style>
