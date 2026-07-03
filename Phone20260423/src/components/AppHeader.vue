<template>
  <div class="app-header">
    <div class="header-row">
      <div class="brand">
        <div class="brand-icon">🦞</div>
        <div class="brand-name">QingClaw</div>
      </div>
      <div style="display:flex;align-items:center;gap:8px">
        <button class="lang-toggle" @click="toggleLocale" :title="locale === 'zh' ? 'Switch to English' : '切换到中文'">
          {{ locale === 'zh' ? '🌐 EN' : '🌐 中文' }}
        </button>
        <span class="perm-badge">{{ currentRoleLabel }}</span>
        <div class="header-badge" :class="statusClass">{{ statusLabel }}</div>
      </div>
    </div>
    <div class="header-metrics">
      <div class="hm"><div class="hm-val blue">{{ store.vehicles.length }}</div><div class="hm-lbl">{{ t('header.vehicles') }}</div></div>
      <div class="hm-dot"></div>
      <div class="hm"><div class="hm-val green">{{ todayOrders.toLocaleString() }}</div><div class="hm-lbl">{{ t('header.todayOrders') }}</div></div>
      <div class="hm-dot"></div>
      <div class="hm"><div class="hm-val orange">{{ completionRate }}%</div><div class="hm-lbl">{{ t('header.completionRate') }}</div></div>
    </div>
  </div>
</template>

<script setup>
import { computed } from 'vue'
import { store, currentRoleLabel } from '../store/index.js'
import { useWebSocket } from '../composables/useWebSocket.js'
import { t, locale, toggleLocale } from '../i18n/index.js'

const { connectionStatus } = useWebSocket()

const todayOrders = computed(() => store.logs.length)

const completionRate = computed(() => {
  const total = store.vehicles.length
  if (total === 0) return 0
  const completed = store.vehicles.filter(v => v.status !== 'busy' && v.status !== 'fault').length
  return ((completed / total) * 100).toFixed(1)
})

const statusLabel = computed(() => {
  if (connectionStatus.value === 'connected') return t('header.online')
  if (connectionStatus.value === 'connecting') return t('header.connecting')
  return t('header.offline')
})

const statusClass = computed(() => {
  if (connectionStatus.value === 'connected') return 'status-connected'
  if (connectionStatus.value === 'connecting') return 'status-connecting'
  return 'status-disconnected'
})
</script>

<style scoped>
.lang-toggle {
  padding: 4px 10px;
  border-radius: 8px;
  border: 0.5px solid rgba(255,255,255,0.12);
  background: rgba(255,255,255,0.08);
  color: var(--text2);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  font-family: inherit;
  transition: all 0.2s ease;
  white-space: nowrap;
}
.lang-toggle:hover {
  background: rgba(74,158,255,0.15);
  color: var(--blue);
  border-color: rgba(74,158,255,0.3);
}
</style>
