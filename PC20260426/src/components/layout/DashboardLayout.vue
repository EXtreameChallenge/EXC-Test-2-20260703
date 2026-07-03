<template>
  <div class="dashboard-layout">
    <CommandPalette ref="commandPaletteRef" />

    <!-- 移动端侧边栏遮罩 -->
    <div v-if="!sidebarCollapsed && isMobile" class="sidebar-overlay" @click="sidebarCollapsed = true"></div>

    <aside class="sidebar" :class="{ collapsed: sidebarCollapsed }">
      <div class="sidebar-header">
        <div class="brand">
          <div class="brand-icon-svg">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M12 2L2 7l10 5 10-5-10-5z"/>
              <path d="M2 17l10 5 10-5"/>
              <path d="M2 12l10 5 10-5"/>
            </svg>
          </div>
          <span v-show="!sidebarCollapsed" class="brand-name">QingClaw</span>
        </div>
        <button class="collapse-btn" :aria-label="t('nav.collapse')" :aria-expanded="!sidebarCollapsed" @click="sidebarCollapsed = !sidebarCollapsed">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <polyline v-if="sidebarCollapsed" points="9 18 15 12 9 6" />
            <polyline v-else points="15 18 9 12 15 6" />
          </svg>
        </button>
      </div>

      <!-- el-menu 侧边导航栏 -->
      <el-menu
        :default-active="activeMenu"
        mode="vertical"
        :collapse="sidebarCollapsed"
        :collapse-transition="false"
        @select="handleMenuSelect"
        class="sidebar-menu"
      >
        <el-menu-item index="/admin/dashboard">
          <el-icon><Odometer /></el-icon>
          <template #title>{{ t('nav.dashboard') }}</template>
        </el-menu-item>

        <el-sub-menu v-if="hasPermission('fleet')" index="fleet-group">
          <template #title>
            <el-icon><Van /></el-icon>
            <span>{{ t('nav.fleet') }}</span>
          </template>
          <el-menu-item index="/admin/fleet/vehicles">{{ t('nav.vehicles') }}</el-menu-item>
          <el-menu-item index="/admin/fleet/map">{{ t('nav.map') }}</el-menu-item>
          <el-menu-item index="/admin/fleet/scene">{{ t('nav.scene') }}</el-menu-item>
        </el-sub-menu>

        <el-menu-item v-if="hasPermission('dispatch')" index="/admin/dispatch/tasks">
          <el-icon><Location /></el-icon>
          <template #title>{{ t('nav.dispatch') }}</template>
        </el-menu-item>

        <el-menu-item v-if="hasPermission('orders')" index="/admin/orders/list">
          <el-icon><List /></el-icon>
          <template #title>{{ t('nav.orders') }}</template>
        </el-menu-item>

        <el-menu-item v-if="hasPermission('analytics')" index="/admin/analytics/overview">
          <el-icon><TrendCharts /></el-icon>
          <template #title>{{ t('nav.analytics') }}</template>
        </el-menu-item>

        <el-menu-item v-if="hasPermission('ai')" index="/admin/ai/conversation">
          <el-icon><ChatDotRound /></el-icon>
          <template #title>{{ t('nav.ai') }}</template>
        </el-menu-item>

        <el-sub-menu v-if="hasPermission('faults')" index="faults-group">
          <template #title>
            <el-icon><Warning /></el-icon>
            <span>{{ t('nav.alerts') }}</span>
          </template>
          <el-menu-item index="/admin/faults/alerts">{{ t('nav.realtimeAlerts') }}</el-menu-item>
          <el-menu-item index="/admin/faults/orders">{{ t('nav.workOrders') }}</el-menu-item>
        </el-sub-menu>

        <el-sub-menu v-if="hasPermission('settings')" index="settings-group">
          <template #title>
            <el-icon><Setting /></el-icon>
            <span>{{ t('nav.settings') }}</span>
          </template>
          <el-menu-item index="/admin/settings/users">{{ t('nav.userMgmt') }}</el-menu-item>
          <el-menu-item index="/admin/settings/roles">{{ t('nav.roleMgmt') }}</el-menu-item>
          <el-menu-item index="/admin/settings/config">{{ t('nav.config') }}</el-menu-item>
        </el-sub-menu>
      </el-menu>

      <!-- 最近访问 -->
      <div v-if="!sidebarCollapsed && uiStore.recentVehicles.length > 0" class="recent-section">
        <div class="recent-header">
          <span class="recent-title">
            <el-icon :size="14"><Clock /></el-icon>
            {{ t('nav.recentAccess') }}
          </span>
          <button class="recent-clear" @click="uiStore.clearRecentVehicles()">{{ t('nav.clear') }}</button>
        </div>
        <div class="recent-list">
          <div
            v-for="item in uiStore.recentVehicles"
            :key="item.id"
            class="recent-item"
            @click="router.push(item.path)"
          >
            <el-icon :size="14"><Van /></el-icon>
            <span class="recent-name">{{ item.name }}</span>
          </div>
        </div>
      </div>
    </aside>

    <div class="main-area">
      <header class="top-header">
        <div class="header-left">
          <button class="mobile-menu-btn" :aria-label="t('nav.collapse')" @click="sidebarCollapsed = !sidebarCollapsed">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M3 12h18M3 6h18M3 18h18"/>
            </svg>
          </button>
          <h2 class="page-title">{{ currentPageTitle }}</h2>
        </div>
        <div class="header-center">
          <el-popover placement="bottom" :width="420" trigger="click" :show-after="100" ref="chatPopoverRef">
            <template #reference>
              <div class="ai-search-box" :class="{ active: chatOpen }">
                <svg class="ai-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a7 7 0 0 1 7 7c0 2.4-1.2 4.5-3 5.7V17a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-2.3C6.2 13.5 5 11.4 5 9a7 7 0 0 1 7-7z"/></svg>
                <input v-model="chatInput" type="text" :placeholder="t('chat.placeholder')" class="ai-search-input" @keydown.enter.prevent="handleChatSend" />
                <span v-if="aiChat.isLoading.value" class="ai-search-spinner"></span>
                <kbd v-else class="ai-search-kbd">Enter</kbd>
              </div>
            </template>
            <div class="chat-popover">
              <!-- 快捷操作 -->
              <div v-if="aiChat.messages.value.length === 0" class="chat-quick-actions">
                <div class="chat-quick-label">{{ t('chat.quickCommands') }}</div>
                <div class="chat-quick-grid">
                  <button class="quick-btn" @click="quickChat('当前车队状态总览')">{{ t('chat.fleetStatus') }}</button>
                  <button class="quick-btn" @click="quickChat('查看所有未处理告警')">{{ t('chat.fault') }}</button>
                  <button class="quick-btn" @click="quickChat('推荐最优调度方案')">{{ t('chat.dispatch') }}</button>
                  <button class="quick-btn" @click="quickChat('生成今日运营摘要')">{{ t('chat.charge') }}</button>
                </div>
              </div>
              <!-- 消息列表 -->
              <div class="chat-messages" ref="chatMessagesRef">
                <div v-for="(msg, idx) in aiChat.messages.value" :key="idx" class="chat-msg" :class="msg.role">
                  <div class="chat-msg-avatar">
                    <svg v-if="msg.role === 'assistant'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="14" height="14">
                      <path d="M12 2a7 7 0 0 1 7 7c0 2.4-1.2 4.5-3 5.7V17a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-2.3C6.2 13.5 5 11.4 5 9a7 7 0 0 1 7-7z"/>
                      <path d="M9 21v1a1 1 0 0 0 1 1h4a1 1 0 0 0 1-1v-1"/>
                    </svg>
                    <svg v-else viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="14" height="14">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                      <circle cx="12" cy="7" r="4"/>
                    </svg>
                  </div>
                  <div class="chat-msg-content">
                    <div v-if="msg.role === 'assistant'" class="chat-msg-html" v-html="msg.rendered || msg.text"></div>
                    <div v-else class="chat-msg-text">{{ msg.text }}</div>
                    <!-- Action buttons -->
                    <div v-if="msg.actions && msg.actions.length > 0" class="chat-action-list">
                      <div v-for="(action, ai) in msg.actions" :key="ai" class="chat-action-item">
                        <span class="action-desc">{{ action.confirmText || action.action }}</span>
                        <button class="action-exec-btn" @click="handleChatAction(action)" :disabled="aiChat.actionExecuting.value">
                          {{ aiChat.actionExecuting.value ? t('status.executing') : t('common.confirm') }}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
                <!-- Streaming -->
                <div v-if="aiChat.streamingMessage.value" class="chat-msg assistant">
                  <div class="chat-msg-avatar">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" width="14" height="14">
                      <path d="M12 2a7 7 0 0 1 7 7c0 2.4-1.2 4.5-3 5.7V17a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2v-2.3C6.2 13.5 5 11.4 5 9a7 7 0 0 1 7-7z"/>
                      <path d="M9 21v1a1 1 0 0 0 1 1h4a1 1 0 0 0 1-1v-1"/>
                    </svg>
                  </div>
                  <div class="chat-msg-content">
                    <div class="chat-msg-html" v-html="renderMd(aiChat.streamingMessage.value.text)"></div>
                  </div>
                </div>
              </div>
              <!-- 输入框 -->
              <div class="chat-input-bar">
                <button v-if="aiChat.isLoading.value" class="chat-stop-btn" @click="aiChat.cancelStreaming()" :title="t('common.cancel')">
                  <svg viewBox="0 0 24 24" fill="currentColor" width="14" height="14"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>
                </button>
                <button v-else class="chat-history-btn" @click="$router.push('/admin/ai/conversation')" :title="t('ai.history')">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="14" height="14"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                </button>
                <input v-model="chatInput" class="chat-input-field" :placeholder="t('ai.placeholder')" @keydown.enter.prevent="handleChatSend" />
                <button class="chat-send-btn" @click="handleChatSend" :disabled="!chatInput.trim() || aiChat.isLoading.value">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" width="16" height="16"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
                </button>
              </div>
            </div>
          </el-popover>
        </div>
        <div class="header-right">
          <div class="header-badge online">{{ t('status.online') }}</div>
          <el-popover placement="bottom-end" :width="320" trigger="click">
            <template #reference>
              <button class="notification-bell" :class="{ 'has-alerts': alertCount > 0 }">
                <el-icon :size="18"><Bell /></el-icon>
                <span v-if="alertCount > 0" class="notification-badge">{{ alertCount > 99 ? '99+' : alertCount }}</span>
              </button>
            </template>
            <div class="ai-alert-popover">
              <div class="ai-alert-popover-header">
                <span>{{ t('chat.title') }}</span>
                <button v-if="alertList.length > 0" class="ai-alert-mark-all" @click="aiAlertStore.markAllRead()">{{ t('common.all') }} {{ t('status.completed') }}</button>
              </div>
              <div v-if="alertList.length === 0" class="ai-alert-empty">{{ t('alert.noAlerts') }}</div>
              <div v-else class="ai-alert-list">
                <div v-for="a in alertList.slice(0, 10)" :key="a.id" class="ai-alert-item" :class="['level-' + a.level, { unread: !a.read }]" @click="aiAlertStore.markRead(a.id)">
                  <span class="ai-alert-dot" :class="'dot-' + a.level"></span>
                  <div class="ai-alert-content">
                    <div class="ai-alert-msg">{{ a.message }}</div>
                    <div class="ai-alert-time">{{ a.time }}</div>
                  </div>
                </div>
              </div>
              <div class="ai-alert-footer" @click="$router.push('/admin/faults/alerts')">{{ t('header.viewAllAlerts') }}</div>
            </div>
          </el-popover>
          <button class="theme-toggle" @click="toggleLocale" :title="locale === 'zh' ? 'Switch to English' : '切换到中文'">
            <span style="font-size:13px;font-weight:600">{{ locale === 'zh' ? 'EN' : '中文' }}</span>
          </button>
          <button class="theme-toggle" @click="toggleTheme" :title="currentTheme === 'dark' ? t('header.switchDark') : t('header.switchLight')">
            <el-icon :size="18"><Sunny v-if="currentTheme === 'dark'" /><Moon v-else /></el-icon>
          </button>
          <el-dropdown trigger="click">
            <div class="user-info">
              <div class="user-avatar">{{ (user?.name || 'A').charAt(0) }}</div>
              <span class="user-name">{{ user?.name || t('header.admin') }}</span>
            </div>
            <template #dropdown>
              <el-dropdown-menu>
                <el-dropdown-item @click="handleLogout">{{ t('header.logout') }}</el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </div>
      </header>
      <main class="content-area">
        <div v-if="vehicleStore.isOfflineMode" class="offline-banner">
          <el-icon><Warning /></el-icon>
          <span>{{ t('header.offlineBanner') }}</span>
        </div>
        <ErrorBoundary>
          <router-view />
        </ErrorBoundary>
      </main>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, provide, onMounted, onUnmounted, watch, nextTick } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { useAuthStore } from '../../stores/auth'
import { useVehicleStore } from '../../stores/vehicle'
import { useTaskStore } from '../../stores/task'
import { useOrderStore } from '../../stores/order'
import { useUiStore } from '../../stores/ui'
import { useAIAlertStore } from '../../stores/aiAlert'
import { useAIChat } from '../../composables/useAIChat'
import { marked } from 'marked'
import DOMPurify from 'dompurify'
import { on, off } from '../../utils/websocket'
import {
  Odometer, Van, List, DataAnalysis, ChatDotRound, Warning,
  Setting, Refresh, Document, Iphone, Bell, Clock, Sunny, Moon, TrendCharts,
  Location
} from '@element-plus/icons-vue'
import CommandPalette from '../CommandPalette.vue'
import ErrorBoundary from '../common/ErrorBoundary.vue'
import { useKeyboardShortcuts } from '../../composables/useKeyboardShortcuts'
import { useTheme } from '../../composables/useTheme'
import { t, locale, toggleLocale } from '../../i18n'
import { startSimulation, stopSimulation } from '../../simulation/engine'

const router = useRouter()
const route = useRoute()
const authStore = useAuthStore()
const vehicleStore = useVehicleStore()
const taskStore = useTaskStore()
const orderStore = useOrderStore()
const uiStore = useUiStore()
const aiAlertStore = useAIAlertStore()
const alertList = computed(() => Array.isArray(aiAlertStore.alerts) ? aiAlertStore.alerts : [])
const alertCount = computed(() => typeof aiAlertStore.unreadCount === 'number' ? aiAlertStore.unreadCount : 0)
const { currentTheme, toggleTheme } = useTheme()

// Shared AI Chat composable (synced with AI Center page)
const aiChat = useAIChat()
const chatInput = ref('')
const chatOpen = ref(false)
const chatPopoverRef = ref(null)
const chatMessagesRef = ref(null)

function renderMd(text) {
  if (!text) return ''
  return DOMPurify.sanitize(marked.parse(text))
}

async function handleChatSend() {
  const text = chatInput.value.trim()
  if (!text) return
  chatInput.value = ''
  await aiChat.sendMessage(text)
  scrollChat()
}

async function quickChat(text) {
  await aiChat.sendMessage(text)
  scrollChat()
}

async function handleChatAction(action) {
  const result = await aiChat.executeAction(action)
  ElMessage[result.success ? 'success' : 'error'](result.message)
}

function scrollChat() {
  nextTick(() => {
    if (chatMessagesRef.value) {
      chatMessagesRef.value.scrollTop = chatMessagesRef.value.scrollHeight
    }
  })
}
const sidebarCollapsed = ref(false)
const commandPaletteRef = ref(null)
const isMobile = ref(window.innerWidth <= 768)

// AI 预警定时检测（每 5 分钟）
let aiCheckTimer = null
function startAICheck() {
  aiCheckTimer = setInterval(() => {
    aiAlertStore.runAllChecks(vehicleStore.vehicleList)
  }, 5 * 60 * 1000)
}

useKeyboardShortcuts({ commandPaletteRef })

// Simulation engine: auto-start when offline, stop when online
watch(
  () => vehicleStore.isOfflineMode.value,
  (isOffline) => {
    if (isOffline) {
      startSimulation({
        vehicleList: vehicleStore.vehicleList,
        taskList: taskStore.taskList,
        isOfflineMode: vehicleStore.isOfflineMode,
        statusCounts: vehicleStore.statusCounts,
        vehiclePositions: vehicleStore.vehiclePositions,
        tickOrders: orderStore.tickOrders,
        addMockOrder: orderStore.addMockOrder,
        resetOrders: orderStore.resetOrders,
        addMockTask: taskStore.addMockTask,
        resetTasks: taskStore.resetTasks,
      })
    } else {
      stopSimulation()
    }
  }
)

const user = computed(() => authStore.user)

// provide 当前用户和侧栏状态给子孙组件
provide('currentUser', user)
provide('sidebarCollapsed', sidebarCollapsed)

// 角色权限映射
const rolePermissions = {
  admin: ['dashboard', 'fleet', 'orders', 'dispatch', 'analytics', 'ai', 'faults', 'settings'],
  superadmin: ['dashboard', 'fleet', 'orders', 'dispatch', 'analytics', 'ai', 'faults', 'settings'],
  operator: ['dashboard', 'fleet', 'orders', 'dispatch', 'analytics', 'ai', 'faults'],
  dispatcher: ['dashboard', 'fleet', 'orders', 'dispatch', 'analytics', 'ai'],
  monitor: ['dashboard', 'fleet', 'analytics', 'ai', 'faults'],
  repair: ['dashboard', 'fleet', 'ai', 'faults'],
  driver: ['dashboard', 'fleet', 'ai'],
  viewer: ['dashboard', 'analytics']
}

// 检查用户是否有某个权限
const hasPermission = (section) => {
  const role = user.value?.role || 'viewer'
  const allowed = rolePermissions[role] || rolePermissions.viewer
  return allowed.includes(section)
}

// 当前激活的菜单项，与路由路径对应
const activeMenu = computed(() => route.path)

// 菜单点击跳转
const handleMenuSelect = (index) => {
  router.push(index)
}

const pageTitles = {
  '/admin/dashboard': t('nav.dashboard'),
  '/admin/fleet/vehicles': t('nav.vehicles'),
  '/admin/fleet/map': t('nav.map'),
  '/admin/fleet/scene': t('nav.scene'),
  '/admin/dispatch/tasks': t('nav.dispatch'),
  '/admin/orders/list': t('nav.orders'),
  '/admin/analytics/overview': t('nav.analytics'),
  '/admin/ai/conversation': t('nav.ai'),
  '/admin/faults/alerts': t('nav.realtimeAlerts'),
  '/admin/faults/orders': t('nav.workOrders'),
  '/admin/settings/users': t('nav.userMgmt'),
  '/admin/settings/roles': t('nav.roleMgmt'),
  '/admin/settings/config': t('nav.config')
}

const currentPageTitle = computed(() => {
  return pageTitles[route.path] || t('header.adminPanel')
})

function handleAlertUpdate() {
  // Alerts are handled by aiAlertStore
}

function handleResize() {
  isMobile.value = window.innerWidth <= 768
  if (isMobile.value) {
    sidebarCollapsed.value = true
  }
}

function handleLogout() {
  vehicleStore.cleanupWebSocket()
  taskStore.cleanupWebSocket()
  authStore.logout()
  router.push('/login')
}

onMounted(() => {
  vehicleStore.fetchVehicles()
  vehicleStore.initWebSocket()
  taskStore.fetchTasks()
  taskStore.initWebSocket()
  on('alert-update', handleAlertUpdate)
  window.addEventListener('resize', handleResize)
  handleResize()
  startAICheck()
})

onUnmounted(() => {
  stopSimulation()
  vehicleStore.cleanupWebSocket()
  taskStore.cleanupWebSocket()
  off('alert-update', handleAlertUpdate)
  window.removeEventListener('resize', handleResize)
  if (aiCheckTimer) clearInterval(aiCheckTimer)
})
</script>

<style scoped>
.dashboard-layout {
  display: flex;
  height: 100vh;
  overflow: hidden;
}

/* ─── Sidebar ─── */
.sidebar {
  width: var(--sidebar-width);
  background: var(--bg-glass-heavy);
  backdrop-filter: blur(var(--blur-heavy)) saturate(1.2);
  -webkit-backdrop-filter: blur(var(--blur-heavy)) saturate(1.2);
  border-right: 1px solid var(--border);
  display: flex;
  flex-direction: column;
  transition: width var(--duration-normal) var(--ease-out);
  flex-shrink: 0;
  overflow: hidden;
}

.sidebar.collapsed {
  width: var(--sidebar-collapsed);
}

.sidebar-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: var(--sp-4);
  border-bottom: 1px solid var(--border);
  min-height: var(--header-height);
}

.brand {
  display: flex;
  align-items: center;
  gap: var(--sp-3);
}

.brand-icon-svg {
  width: 28px;
  height: 28px;
  flex-shrink: 0;
  color: var(--accent);
}

.brand-name {
  font-family: var(--font-display);
  font-size: var(--text-xl);
  font-weight: 700;
  color: var(--text-primary);
  white-space: nowrap;
  letter-spacing: 2px;
  text-transform: uppercase;
}

.collapse-btn {
  width: 28px;
  height: 28px;
  border-radius: var(--radius-sm);
  border: none;
  background: var(--bg-raised);
  color: var(--text-tertiary);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  transition: var(--duration-fast) ease;
}

.collapse-btn:hover {
  background: var(--bg-card);
  color: var(--text-primary);
}

.collapse-btn svg {
  width: 16px;
  height: 16px;
}

/* el-menu overrides */
.sidebar-menu {
  flex: 1;
  overflow-y: auto;
  border-right: none;
  background: transparent !important;
}

.sidebar-menu:not(.el-menu--collapse) {
  width: 100%;
}

.sidebar-menu::-webkit-scrollbar {
  width: 4px;
}
.sidebar-menu::-webkit-scrollbar-thumb {
  background: var(--border);
  border-radius: 2px;
}

/* ─── Main Area ─── */
.main-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  min-width: 0;
}

.top-header {
  height: var(--header-height);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 var(--sp-6);
  background: var(--bg-glass-heavy);
  backdrop-filter: blur(var(--blur-heavy)) saturate(1.2);
  -webkit-backdrop-filter: blur(var(--blur-heavy)) saturate(1.2);
  border-bottom: 1px solid var(--border);
  flex-shrink: 0;
}

.header-left {
  display: flex;
  align-items: center;
  gap: var(--sp-4);
}

.mobile-menu-btn {
  display: none;
  width: 36px;
  height: 36px;
  border-radius: var(--radius-md);
  border: none;
  background: var(--bg-raised);
  color: var(--text-secondary);
  cursor: pointer;
  align-items: center;
  justify-content: center;
  transition: var(--duration-fast) ease;
  flex-shrink: 0;
}

.mobile-menu-btn:hover {
  background: var(--bg-card);
  color: var(--text-primary);
}

.mobile-menu-btn svg {
  width: 20px;
  height: 20px;
}

.page-title {
  font-size: var(--text-xl);
  font-weight: 600;
  color: var(--text-primary);
}

.header-center { flex: 1; display: flex; justify-content: center; padding: 0 var(--sp-4); }
.ai-search-box { position: relative; width: 100%; max-width: 400px; }
.ai-search-icon { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); width: 16px; height: 16px; color: var(--neon-purple); z-index: 1; }
.ai-search-input { width: 100%; height: 34px; padding: 0 36px 0 36px; background: var(--bg-raised); border: 1px solid var(--border); border-radius: var(--radius-md); color: var(--text-primary); font-size: 13px; outline: none; transition: all var(--duration-normal) var(--ease-out); }
.ai-search-input:focus { border-color: rgba(185, 79, 255, 0.4); background: var(--bg-card); box-shadow: 0 0 0 2px rgba(185, 79, 255, 0.1); }
.ai-search-input::placeholder { color: var(--text-disabled); font-size: 13px; }
.ai-search-kbd { position: absolute; right: 8px; top: 50%; transform: translateY(-50%); padding: 1px 6px; font-size: 10px; color: var(--text-disabled); background: var(--bg-base); border: 1px solid var(--border); border-radius: 4px; pointer-events: none; }
.ai-search-spinner { position: absolute; right: 10px; top: 50%; transform: translateY(-50%); width: 16px; height: 16px; border: 2px solid var(--border); border-top-color: var(--neon-purple); border-radius: 50%; animation: spin 0.6s linear infinite; }
@keyframes spin { to { transform: translateY(-50%) rotate(360deg); } }

/* Chat popover */
.chat-popover { display: flex; flex-direction: column; height: 400px; margin: -12px; }
.chat-quick-actions { padding: 10px 12px; border-bottom: 1px solid var(--border); }
.chat-quick-label { font-size: 11px; color: var(--text-tertiary); font-weight: 600; margin-bottom: 8px; text-transform: uppercase; letter-spacing: 0.5px; }
.chat-quick-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }
.quick-btn { padding: 7px 10px; border: 1px solid var(--border); border-radius: 8px; background: var(--bg-raised); color: var(--text-secondary); font-size: 12px; cursor: pointer; transition: all 0.15s; text-align: left; }
.quick-btn:hover { border-color: rgba(185, 79, 255, 0.4); color: var(--neon-purple); background: rgba(185, 79, 255, 0.06); }

.chat-messages { flex: 1; overflow-y: auto; padding: 10px 12px; display: flex; flex-direction: column; gap: 10px; }
.chat-msg { display: flex; gap: 8px; }
.chat-msg.user { flex-direction: row-reverse; }
.chat-msg-avatar { width: 24px; height: 24px; border-radius: 50%; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.chat-msg.assistant .chat-msg-avatar { background: rgba(185, 79, 255, 0.15); color: var(--neon-purple); }
.chat-msg.user .chat-msg-avatar { background: var(--accent); color: white; }
.chat-msg-content { max-width: 80%; min-width: 0; }
.chat-msg.user .chat-msg-content { text-align: right; }
.chat-msg-text { padding: 7px 12px; border-radius: 12px; font-size: 13px; line-height: 1.5; }
.chat-msg.user .chat-msg-text { background: rgba(58, 129, 246, 0.85); color: #fff; border-bottom-right-radius: 4px; backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); }
.chat-msg.assistant .chat-msg-text { background: var(--bg-raised); color: var(--text-primary); border-bottom-left-radius: 4px; backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); }
.chat-msg-html { padding: 7px 12px; border-radius: 12px; font-size: 13px; line-height: 1.6; background: var(--bg-raised); color: var(--text-primary); border-bottom-left-radius: 4px; backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); }
.chat-msg-html :deep(p) { margin: 0 0 6px; }
.chat-msg-html :deep(p:last-child) { margin-bottom: 0; }
.chat-msg-html :deep(ul), .chat-msg-html :deep(ol) { margin: 4px 0; padding-left: 18px; }
.chat-msg-html :deep(code) { background: var(--bg-base); padding: 1px 4px; border-radius: 3px; font-size: 12px; }

.chat-action-list { margin-top: 6px; display: flex; flex-direction: column; gap: 4px; }
.chat-action-item { display: flex; align-items: center; justify-content: space-between; padding: 5px 10px; background: rgba(0, 212, 255, 0.06); border: 1px solid rgba(0, 212, 255, 0.2); border-radius: 8px; }
.action-desc { font-size: 12px; color: var(--text-secondary); }
.action-exec-btn { padding: 3px 10px; border: 1px solid rgba(0, 255, 136, 0.3); border-radius: 6px; background: rgba(0, 255, 136, 0.08); color: var(--neon-green); font-size: 11px; font-weight: 600; cursor: pointer; transition: all 0.15s; }
.action-exec-btn:hover { background: rgba(0, 255, 136, 0.15); }
.action-exec-btn:disabled { opacity: 0.5; cursor: not-allowed; }

.chat-input-bar { display: flex; align-items: center; gap: 6px; padding: 8px 12px; border-top: 1px solid var(--border); }
.chat-stop-btn, .chat-history-btn { width: 28px; height: 28px; border-radius: 6px; border: 1px solid var(--border); background: var(--bg-raised); color: var(--text-tertiary); cursor: pointer; display: flex; align-items: center; justify-content: center; flex-shrink: 0; transition: all 0.15s; }
.chat-stop-btn:hover { border-color: var(--status-red); color: var(--status-red); background: rgba(255, 59, 92, 0.08); }
.chat-history-btn:hover { border-color: var(--neon-purple); color: var(--neon-purple); background: rgba(185, 79, 255, 0.08); }
.chat-input-field { flex: 1; height: 32px; padding: 0 10px; background: var(--bg-raised); border: 1px solid var(--border); border-radius: 8px; color: var(--text-primary); font-size: 13px; outline: none; transition: border-color 0.15s; }
.chat-input-field:focus { border-color: rgba(185, 79, 255, 0.4); }
.chat-send-btn { width: 32px; height: 32px; border-radius: 8px; border: none; background: linear-gradient(135deg, var(--neon-purple), var(--neon-blue)); color: white; cursor: pointer; display: flex; align-items: center; justify-content: center; flex-shrink: 0; transition: all 0.15s; }
.chat-send-btn:hover { transform: scale(1.05); }
.chat-send-btn:disabled { opacity: 0.4; cursor: not-allowed; transform: none; }

.header-right {
  display: flex;
  align-items: center;
  gap: var(--sp-4);
}

.header-badge {
  padding: var(--sp-1) var(--sp-3);
  border-radius: var(--radius-sm);
  font-size: var(--text-xs);
  font-weight: 600;
}

.header-badge.online {
  background: rgba(48, 209, 88, 0.12);
  color: var(--status-green);
  border: 1px solid rgba(48, 209, 88, 0.2);
}

.notification-bell {
  position: relative;
  width: 36px;
  height: 36px;
  border-radius: var(--radius-md);
  border: none;
  background: var(--bg-raised);
  color: var(--text-tertiary);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: var(--duration-fast) ease;
}

.notification-bell:hover {
  background: var(--bg-card);
  color: var(--text-primary);
}
.notification-bell.has-alerts { border-color: rgba(185, 79, 255, 0.4); color: var(--neon-purple); animation: ai-pulse 2s infinite; }

.notification-badge {
  position: absolute;
  top: -4px;
  right: -4px;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border-radius: 9px;
  background: var(--neon-purple);
  color: white;
  font-size: 10px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}

@keyframes ai-pulse { 0%, 100% { box-shadow: 0 0 0 0 rgba(185, 79, 255, 0.3); } 50% { box-shadow: 0 0 0 6px rgba(185, 79, 255, 0); } }

.ai-alert-popover { max-height: 360px; overflow-y: auto; }
.ai-alert-popover-header { display: flex; justify-content: space-between; align-items: center; padding-bottom: 8px; border-bottom: 1px solid var(--border); margin-bottom: 8px; font-size: 14px; font-weight: 600; color: var(--text-primary); }
.ai-alert-mark-all { font-size: 12px; color: var(--neon-purple); background: none; border: none; cursor: pointer; }
.ai-alert-empty { text-align: center; padding: 20px; color: var(--text-tertiary); font-size: 13px; }
.ai-alert-list { display: flex; flex-direction: column; gap: 6px; }
.ai-alert-item { display: flex; gap: 8px; padding: 8px; border-radius: var(--radius-sm); cursor: pointer; transition: background 0.15s; }
.ai-alert-item:hover { background: var(--bg-raised); }
.ai-alert-item.unread { background: rgba(185, 79, 255, 0.05); }
.ai-alert-item.level-critical { border-left: 3px solid var(--status-red); }
.ai-alert-item.level-warning { border-left: 3px solid var(--status-orange); }
.ai-alert-item.level-info { border-left: 3px solid var(--neon-blue); }
.ai-alert-dot { width: 6px; height: 6px; border-radius: 50%; margin-top: 6px; flex-shrink: 0; }
.ai-alert-dot.dot-critical { background: var(--status-red); }
.ai-alert-dot.dot-warning { background: var(--status-orange); }
.ai-alert-dot.dot-info { background: var(--neon-blue); }
.ai-alert-content { flex: 1; min-width: 0; }
.ai-alert-msg { font-size: 13px; color: var(--text-primary); line-height: 1.4; }
.ai-alert-time { font-size: 11px; color: var(--text-disabled); margin-top: 2px; }
.ai-alert-footer { text-align: center; padding: 8px; margin-top: 8px; border-top: 1px solid var(--border); font-size: 12px; color: var(--neon-blue); cursor: pointer; transition: color 0.15s; }
.ai-alert-footer:hover { color: var(--accent-hover); }

.theme-toggle {
  width: 36px;
  height: 36px;
  border-radius: var(--radius-md);
  border: 1px solid var(--border);
  background: var(--bg-raised);
  color: var(--text-secondary);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: all var(--duration-fast) ease;
}

.theme-toggle:hover {
  background: var(--bg-card);
  color: var(--accent);
  border-color: var(--border-hover);
  box-shadow: var(--glow-blue);
}

.user-info {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  cursor: pointer;
  padding: var(--sp-1) var(--sp-2);
  border-radius: var(--radius-sm);
  transition: var(--duration-fast) ease;
}

.user-info:hover {
  background: var(--bg-raised);
}

.user-avatar {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: var(--accent);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: var(--text-base);
  font-weight: 700;
  color: white;
}

.user-name {
  font-size: var(--text-sm);
  font-weight: 500;
  color: var(--text-secondary);
}

.content-area {
  flex: 1;
  overflow-y: auto;
  padding: var(--sp-6);
  background: var(--bg-base);
}

.offline-banner {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  padding: 10px var(--sp-4);
  margin-bottom: var(--sp-4);
  background: rgba(255, 159, 10, 0.1);
  border: 1px solid rgba(255, 159, 10, 0.25);
  border-radius: var(--radius-md);
  color: var(--status-orange);
  font-size: var(--text-sm);
  font-weight: 500;
}

/* ─── Recent Section ─── */
.recent-section {
  padding: var(--sp-3);
  border-top: 1px solid var(--border);
}

.recent-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--sp-2);
}

.recent-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 11px;
  font-weight: 600;
  color: var(--text-tertiary);
  text-transform: uppercase;
  letter-spacing: 0.5px;
}

.recent-clear {
  background: none;
  border: none;
  color: var(--text-tertiary);
  font-size: 11px;
  cursor: pointer;
  padding: 2px 6px;
  border-radius: var(--radius-sm);
  transition: var(--duration-fast) ease;
}

.recent-clear:hover {
  background: var(--bg-raised);
  color: var(--text-secondary);
}

.recent-list {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.recent-item {
  display: flex;
  align-items: center;
  gap: var(--sp-2);
  padding: var(--sp-2) 10px;
  border-radius: var(--radius-sm);
  cursor: pointer;
  transition: var(--duration-fast) ease;
  color: var(--text-secondary);
}

.recent-item:hover {
  background: var(--bg-raised);
  color: var(--text-primary);
}

.recent-name {
  font-size: var(--text-xs);
  font-weight: 500;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* ─── Responsive ─── */
@media (max-width: 768px) {
  .mobile-menu-btn {
    display: flex;
  }

  .sidebar {
    position: fixed;
    top: 0;
    left: 0;
    height: 100vh;
    z-index: var(--z-modal);
    transform: translateX(-100%);
    transition: transform var(--duration-normal) var(--ease-spring);
  }

  .sidebar:not(.collapsed) {
    transform: translateX(0);
    width: var(--sidebar-width) !important;
    box-shadow: var(--shadow-lg);
  }

  .sidebar.collapsed {
    transform: translateX(-100%);
  }

  .sidebar-overlay {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.5);
    backdrop-filter: blur(4px);
    z-index: calc(var(--z-modal) - 1);
  }

  .top-header {
    padding: 0 var(--sp-4);
  }

  .page-title {
    font-size: var(--text-lg);
  }

  .header-badge {
    display: none;
  }

  .content-area {
    padding: var(--sp-4);
  }

  .recent-section {
    display: none;
  }
}

@media (min-width: 769px) {
  .sidebar-overlay {
    display: none;
  }
}
</style>
