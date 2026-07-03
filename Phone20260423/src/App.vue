<template>
  <div class="mobile-app">
    <div class="bg-animate"></div>
    <div class="orb orb-1"></div>
    <div class="orb orb-2"></div>
    <div class="orb orb-3"></div>
    <div class="orb orb-4"></div>
    <div class="noise-overlay"></div>

    <Toast :visible="toastVisible" :title="toastTitle" :detail="toastDetail" />
    <LoginOverlay :visible="store.showLogin" />
    <SecurityModal
      :visible="securityModalVisible"
      :subtitle="securitySub"
      :checks="securityChecks"
      :btn-disabled="securityBtnDisabled"
      @confirm="confirmSecurity"
    />

    <AppHeader />

    <ErrorBoundary>
      <div class="main-area">
        <FleetView />
        <ChatView
          :messages="messages"
          :is-typing="isTyping"
          @chat-click="handleChatClick"
          @page-ref="chatPageRef = $event"
        />
        <ProfileView
          @logout="onLogout"
          @open-vehicle-modal="vehicleModalVisible = true"
          @open-company-modal="companyModalVisible = true"
          @show-profile-modal="onShowProfileModal"
          @show-info-modal="onShowInfoModal"
        />
      </div>
    </ErrorBoundary>

    <BottomNav
      ref="bottomNavRef"
      :input-text="inputText"
      :is-recording="isRecording"
      @tab-change="goTab"
      @send="onSend"
      @voice-toggle="onVoiceToggle"
      @chip-send="onChipSend"
      @update:input-text="inputText = $event"
    />

    <VehicleModal :visible="vehicleModalVisible" @close="vehicleModalVisible = false" />
    <CompanyModal :visible="companyModalVisible" @close="companyModalVisible = false" />
    <ProfileModal :visible="editProfileModalVisible" @close="editProfileModalVisible = false" />
    <InfoModal :visible="infoModalVisible" :title="infoModalTitle" :content="infoModalContent" @close="infoModalVisible = false" />
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import { store } from './store/index.js'
import { useChat } from './composables/useChat.js'
import { useFleet } from './composables/useFleet.js'
import { useAuth } from './composables/useAuth.js'
import { useVoice } from './composables/useVoice.js'
import { useToast } from './composables/useToast.js'
import { disconnectWebSocket } from './sync.js'
import { t } from './i18n/index.js'

import Toast from './components/Toast.vue'
import LoginOverlay from './components/LoginOverlay.vue'
import SecurityModal from './components/SecurityModal.vue'
import AppHeader from './components/AppHeader.vue'
import BottomNav from './components/BottomNav.vue'
import VehicleModal from './components/VehicleModal.vue'
import CompanyModal from './components/CompanyModal.vue'
import ProfileModal from './components/ProfileModal.vue'
import InfoModal from './components/InfoModal.vue'
import ErrorBoundary from './components/ErrorBoundary.vue'
import FleetView from './views/FleetView.vue'
import ChatView from './views/ChatView.vue'
import ProfileView from './views/ProfileView.vue'

const { showToast, toastVisible, toastTitle, toastDetail } = useToast()
const { loadVehiclesFromBackend, loadAlertsFromBackend, profileForm } = useFleet()
const { handleLogout, enterApp, checkAPIHealth } = useAuth()

const bottomNavRef = ref(null)
const chatPageRef = ref(null)

const {
  messages, inputText, isTyping,
  securityModalVisible, securitySub, securityChecks, securityBtnDisabled,
  infoModalVisible, infoModalTitle, infoModalContent,
  addMsg, autoResize, scrollChat, handleChatClick,
  sendMsg, sendChip, confirmSecurity, cleanup: cleanupChat
} = useChat(chatPageRef)

const { isRecording, toggleVoice, cleanup: cleanupVoice } = useVoice(inputText, autoResize)

const vehicleModalVisible = ref(false)
const companyModalVisible = ref(false)
const editProfileModalVisible = ref(false)

function goTab(tab) {
  store.curTab = tab
  if (tab === 'chat') {
    nextTick(() => {
      setTimeout(() => { scrollChat() }, 350)
    })
  }
  if (tab === 'fleet') {
    store.fleetViewMode = 'data'
  }
}

function onSend() { sendMsg() }
function onVoiceToggle() { toggleVoice() }
function onChipSend(cmd) { sendChip(cmd) }

function onLogout() {
  handleLogout()
  cleanupChat()
  cleanupVoice()
}

function onShowProfileModal(data) {
  profileForm.name = data.name
  profileForm.phone = data.phone
  editProfileModalVisible.value = true
}

function onShowInfoModal({ title, content }) {
  infoModalTitle.value = title
  infoModalContent.value = content
  infoModalVisible.value = true
}

const handleAuthExpired = () => {
  store.showLogin = true
  showToast(t('toast.loginExpired'), t('toast.loginExpiredDetail'))
}

onMounted(() => {
  window.addEventListener('auth-expired', handleAuthExpired)

  const savedToken = localStorage.getItem('token')
  if (savedToken) {
    try {
      const payload = JSON.parse(atob(savedToken.split('.')[1]))
      if (payload.exp && payload.exp * 1000 < Date.now()) {
        localStorage.removeItem('token')
        localStorage.removeItem('refreshToken')
        store.showLogin = true
        return
      }
    } catch (e) {
      localStorage.removeItem('token')
      localStorage.removeItem('refreshToken')
      store.showLogin = true
      return
    }
    store.currentUser.name = '用户'
    store.showLogin = false
    loadVehiclesFromBackend()
    loadAlertsFromBackend()
    enterApp()

    setTimeout(() => {
      goTab('chat')
      setTimeout(() => {
        addMsg(`<div class="plan-card" style="border-left:3px solid var(--blue)"><div class="plan-header"><div class="plan-header-icon" style="background:linear-gradient(135deg,#4a9eff,#6366f1)">🤖</div><div class="plan-header-text"><div class="plan-title">${t('chat.welcome.title')}</div><div class="plan-date">${t('chat.welcome.subtitle')}</div></div></div><div class="plan-section"><div class="plan-section-title">${t('chat.welcome.capabilities')}</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px"><div class="plan-time-item" style="flex-direction:column;padding:10px"><span style="font-size:18px">📋</span><span style="font-size:11px;text-align:center">${t('chat.welcome.fleetStatus')}</span></div><div class="plan-time-item" style="flex-direction:column;padding:10px"><span style="font-size:18px">🔋</span><span style="font-size:11px;text-align:center">${t('chat.welcome.charge')}</span></div><div class="plan-time-item" style="flex-direction:column;padding:10px"><span style="font-size:18px">📊</span><span style="font-size:11px;text-align:center">${t('chat.welcome.opsData')}</span></div><div class="plan-time-item" style="flex-direction:column;padding:10px"><span style="font-size:18px">📅</span><span style="font-size:11px;text-align:center">${t('chat.welcome.plan')}</span></div></div></div><div class="plan-section"><div class="plan-section-title">${t('chat.welcome.howto')}</div><div style="display:flex;flex-direction:column;gap:6px"><div class="plan-time-item"><span class="plan-time-badge" style="background:rgba(74,158,255,0.12);color:var(--blue);border-color:rgba(74,158,255,0.2)">1</span><span class="plan-time-task">${t('chat.welcome.step1')}</span></div><div class="plan-time-item"><span class="plan-time-badge" style="background:rgba(192,132,252,0.12);color:var(--purple);border-color:rgba(192,132,252,0.2)">2</span><span class="plan-time-task">${t('chat.welcome.step2')}</span></div><div class="plan-time-item"><span class="plan-time-badge" style="background:rgba(74,222,128,0.12);color:var(--green);border-color:rgba(74,222,128,0.2)">3</span><span class="plan-time-task">${t('chat.welcome.step3')}</span></div></div></div><div class="plan-alert-box ok"><span class="plan-alert-icon">🦞</span><span class="plan-alert-text">${t('chat.welcome.ready')}</span></div></div>`, 'ai')
      }, 400)
    }, 500)
  }
})

onUnmounted(() => {
  window.removeEventListener('auth-expired', handleAuthExpired)
  disconnectWebSocket()
  cleanupChat()
  cleanupVoice()
})
</script>

<style>
.page-enter-active, .page-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}
.page-enter-from { opacity: 0; transform: translateX(20px); }
.page-leave-to { opacity: 0; transform: translateX(-20px); }

@keyframes msgSlideIn {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}
.msg { animation: msgSlideIn 0.3s ease forwards; }
.msg.user { animation-name: msgSlideInRight; }
@keyframes msgSlideInRight {
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: translateY(0); }
}
</style>
