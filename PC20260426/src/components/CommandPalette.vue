<template>
  <Teleport to="body">
    <Transition name="palette">
      <div v-if="visible" class="palette-overlay" role="dialog" aria-modal="true" @click.self="close">
        <div class="palette-container" :aria-label="t('cmd.title')" @keydown.escape="close" @keydown.up.prevent="moveUp" @keydown.down.prevent="moveDown" @keydown.enter="execute">
          <div class="palette-input-row">
            <svg class="palette-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/>
            </svg>
            <input
              ref="inputRef"
              v-model="query"
              class="palette-input"
              :placeholder="t('cmd.searchPlaceholder')"
              spellcheck="false"
              :aria-label="t('cmd.title')"
            />
            <kbd class="palette-kbd">ESC</kbd>
          </div>
          <div class="palette-results" v-if="filteredItems.length > 0">
            <div v-for="(group, gi) in groupedItems" :key="group.label" class="palette-group">
              <div class="palette-group-label">{{ group.label }}</div>
              <div
                v-for="(item, ii) in group.items"
                :key="item.id"
                class="palette-item"
                :class="{ active: flatIndex(gi, ii) === selectedIndex }"
                @click="executeItem(item)"
                @mouseenter="selectedIndex = flatIndex(gi, ii)"
              >
                <div class="palette-item-icon" :class="item.iconClass">
                  <component :is="item.icon" v-if="item.icon" />
                  <span v-else>{{ item.iconText }}</span>
                </div>
                <div class="palette-item-content">
                  <div class="palette-item-title">{{ item.title }}</div>
                  <div class="palette-item-desc" v-if="item.description">{{ item.description }}</div>
                </div>
                <div class="palette-item-shortcut" v-if="item.shortcut">
                  <kbd v-for="k in item.shortcut.split('+')" :key="k">{{ k }}</kbd>
                </div>
              </div>
            </div>
          </div>
          <div v-else class="palette-empty">
            <span>{{ t('cmd.noResults') }}</span>
          </div>
          <div class="palette-footer">
            <span><kbd>↑</kbd><kbd>↓</kbd> {{ t('cmd.navigate') }}</span>
            <span><kbd>↵</kbd> {{ t('cmd.execute') }}</span>
            <span><kbd>ESC</kbd> {{ t('cmd.close') }}</span>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup>
import { ref, computed, watch, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useVehicleStore } from '../stores/vehicle'
import { t, locale } from '../i18n'
import {
  Odometer, Van, List, DataAnalysis, ChatDotRound, Warning,
  Setting, Refresh, Document, Plus
} from '@element-plus/icons-vue'

const router = useRouter()
const vehicleStore = useVehicleStore()

const visible = ref(false)
const query = ref('')
const selectedIndex = ref(0)
const inputRef = ref(null)

const navItems = computed(() => [
  { id: 'nav-dashboard', type: 'nav', title: t('nav.dashboard'), description: '数据大屏与实时监控', icon: Odometer, iconClass: 'ic-blue', path: '/admin/dashboard', shortcut: '1' },
  { id: 'nav-vehicles', type: 'nav', title: t('nav.vehicles'), description: '车队列表与状态管理', icon: Van, iconClass: 'ic-green', path: '/admin/fleet/vehicles', shortcut: '2' },
  { id: 'nav-tasks', type: 'nav', title: t('nav.dispatch'), description: '配送任务列表', icon: List, iconClass: 'ic-orange', path: '/admin/dispatch/tasks', shortcut: '3' },
  { id: 'nav-analytics', type: 'nav', title: t('nav.analytics'), description: '运营数据概览', icon: DataAnalysis, iconClass: 'ic-purple', path: '/admin/analytics/overview', shortcut: '4' },
  { id: 'nav-ai', type: 'nav', title: t('nav.ai'), description: '智能助手对话', icon: ChatDotRound, iconClass: 'ic-cyan', path: '/admin/ai/conversation', shortcut: '5' },
  { id: 'nav-alerts', type: 'nav', title: t('alert.realtime'), description: '故障告警列表', icon: Warning, iconClass: 'ic-red', path: '/admin/faults/alerts', shortcut: '6' },
  { id: 'nav-orders', type: 'nav', title: t('alert.workOrder'), description: '维修工单列表', icon: Document, iconClass: 'ic-orange', path: '/admin/faults/orders' },
  { id: 'nav-users', type: 'nav', title: t('nav.userMgmt'), description: '系统用户管理', icon: Setting, iconClass: 'ic-gray', path: '/admin/settings/users' },
])

const actionItems = computed(() => [
  { id: 'act-new-task', type: 'action', title: t('cmd.newTask'), description: '创建新的配送任务', icon: Plus, iconClass: 'ic-blue', path: '/admin/dispatch/tasks', shortcut: 'N' },
  { id: 'act-refresh', type: 'action', title: t('cmd.refreshData'), description: '重新加载当前页面数据', icon: Refresh, iconClass: 'ic-green', action: 'refresh' },
])

function getVehicleItems() {
  return vehicleStore.vehicleList.slice(0, 10).map(v => ({
    id: `veh-${v.id}`,
    type: 'vehicle',
    title: v.name || v.id,
    description: `${v.model} · ${v.status} · ${t('cmd.battery', { pct: v.battery })}`,
    icon: Van,
    iconClass: v.status === 'fault' ? 'ic-red' : v.status === 'charging' ? 'ic-orange' : 'ic-green',
    path: `/admin/fleet/vehicles/${v.id}`
  }))
}

const allItems = computed(() => {
  const vehicles = getVehicleItems()
  return [...actionItems.value, ...navItems.value, ...vehicles]
})

const filteredItems = computed(() => {
  if (!query.value.trim()) return allItems.value
  const q = query.value.toLowerCase()
  return allItems.value.filter(item =>
    item.title.toLowerCase().includes(q) ||
    (item.description && item.description.toLowerCase().includes(q))
  )
})

const groupedItems = computed(() => {
  const groups = {}
  const typeLabels = { action: t('cmd.actionGroup'), nav: t('cmd.navGroup'), vehicle: t('cmd.vehicleGroup') }
  for (const item of filteredItems.value) {
    const label = typeLabels[item.type] || t('cmd.otherGroup')
    if (!groups[label]) groups[label] = { label, items: [] }
    groups[label].items.push(item)
  }
  return Object.values(groups)
})

function flatIndex(groupIdx, itemIdx) {
  let idx = 0
  for (let i = 0; i < groupIdx; i++) {
    idx += groupedItems.value[i].items.length
  }
  return idx + itemIdx
}

function moveUp() {
  if (selectedIndex.value > 0) selectedIndex.value--
}

function moveDown() {
  if (selectedIndex.value < filteredItems.value.length - 1) selectedIndex.value++
}

function execute() {
  const item = filteredItems.value[selectedIndex.value]
  if (item) executeItem(item)
}

function executeItem(item) {
  close()
  if (item.action === 'refresh') {
    window.location.reload()
    return
  }
  if (item.path) {
    router.push(item.path)
  }
}

function open() {
  visible.value = true
  query.value = ''
  selectedIndex.value = 0
  nextTick(() => inputRef.value?.focus())
}

function close() {
  visible.value = false
  query.value = ''
}

function toggle() {
  visible.value ? close() : open()
}

watch(query, () => { selectedIndex.value = 0 })

defineExpose({ open, close, toggle })
</script>

<style scoped>
.palette-overlay {
  position: fixed;
  inset: 0;
  z-index: 9999;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: 15vh;
  background: rgba(0, 0, 0, 0.55);
  backdrop-filter: blur(8px);
}

.palette-container {
  width: 580px;
  max-width: 90vw;
  max-height: 480px;
  background: var(--bg-glass-heavy);
  backdrop-filter: blur(var(--blur-heavy)) saturate(1.3);
  -webkit-backdrop-filter: blur(var(--blur-heavy)) saturate(1.3);
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 16px;
  box-shadow: 0 24px 80px rgba(0, 0, 0, 0.6), 0 0 0 1px rgba(255, 255, 255, 0.05);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  animation: paletteIn 0.2s var(--ease-spring);
}

@keyframes paletteIn {
  from { opacity: 0; transform: scale(0.96) translateY(-8px); }
  to { opacity: 1; transform: scale(1) translateY(0); }
}

.palette-input-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 20px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.palette-search-icon {
  width: 20px;
  height: 20px;
  color: rgba(255, 255, 255, 0.3);
  flex-shrink: 0;
}

.palette-input {
  flex: 1;
  background: transparent;
  border: none;
  outline: none;
  color: #f0f0f8;
  font-size: 15px;
  font-family: inherit;
}

.palette-input::placeholder {
  color: rgba(255, 255, 255, 0.3);
}

.palette-kbd {
  padding: 2px 6px;
  font-size: 11px;
  font-family: inherit;
  color: rgba(255, 255, 255, 0.4);
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 4px;
  flex-shrink: 0;
}

.palette-results {
  overflow-y: auto;
  padding: 8px;
  flex: 1;
}

.palette-group-label {
  font-size: 11px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.35);
  text-transform: uppercase;
  letter-spacing: 0.5px;
  padding: 8px 12px 4px;
}

.palette-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border-radius: 10px;
  cursor: pointer;
  transition: background 0.15s;
}

.palette-item:hover,
.palette-item.active {
  background: rgba(74, 158, 255, 0.1);
}

.palette-item-icon {
  width: 32px;
  height: 32px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  font-size: 16px;
}

.ic-blue { background: rgba(74, 158, 255, 0.15); color: #4a9eff; }
.ic-green { background: rgba(34, 197, 94, 0.15); color: #4ade80; }
.ic-orange { background: rgba(245, 158, 11, 0.15); color: #fbbf24; }
.ic-red { background: rgba(239, 68, 68, 0.15); color: #f87171; }
.ic-purple { background: rgba(168, 85, 247, 0.15); color: #c084fc; }
.ic-cyan { background: rgba(34, 211, 238, 0.15); color: #22d3ee; }
.ic-gray { background: rgba(148, 163, 184, 0.15); color: #94a3b8; }

.palette-item-content {
  flex: 1;
  min-width: 0;
}

.palette-item-title {
  font-size: 14px;
  font-weight: 500;
  color: #f0f0f8;
}

.palette-item-desc {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.4);
  margin-top: 1px;
}

.palette-item-shortcut {
  display: flex;
  gap: 4px;
  flex-shrink: 0;
}

.palette-item-shortcut kbd {
  padding: 2px 6px;
  font-size: 11px;
  font-family: inherit;
  color: rgba(255, 255, 255, 0.4);
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 4px;
}

.palette-empty {
  padding: 32px;
  text-align: center;
  color: rgba(255, 255, 255, 0.3);
  font-size: 14px;
}

.palette-footer {
  display: flex;
  gap: 16px;
  padding: 10px 20px;
  border-top: 1px solid rgba(255, 255, 255, 0.06);
  color: rgba(255, 255, 255, 0.3);
  font-size: 12px;
}

.palette-footer kbd {
  padding: 1px 4px;
  font-size: 11px;
  font-family: inherit;
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 3px;
  margin-right: 3px;
}

.palette-enter-active { animation: paletteIn 0.2s var(--ease-spring); }
.palette-leave-active { animation: paletteOut 0.15s ease-out; }
@keyframes paletteOut {
  from { opacity: 1; transform: scale(1); }
  to { opacity: 0; transform: scale(0.96); }
}

@media (max-width: 768px) {
  .palette-overlay { padding-top: 8vh; }
  .palette-container { width: 95vw; max-height: 70vh; }
  .palette-footer { display: none; }
}
</style>
