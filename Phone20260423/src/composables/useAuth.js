import * as api from '../api.js'
import { store, roleConfig } from '../store/index.js'
import { useToast } from './useToast.js'
import { useFleet } from './useFleet.js'
import { useWebSocket } from './useWebSocket.js'
import { t } from '../i18n/index.js'

export function useAuth() {
  const { showToast } = useToast()
  const { loadVehiclesFromBackend, loadAlertsFromBackend, loadCompanyInfo } = useFleet()
  const ws = useWebSocket()

  async function handleLogin(loginAccount, loginPassword) {
    try {
      const res = await api.login(loginAccount.trim(), loginPassword)
      const data = res.data?.data || res.data
      const token = data.accessToken || data.token
      if (token) {
        localStorage.setItem('token', token)
        if (data.refreshToken) localStorage.setItem('refreshToken', data.refreshToken)
      }
      const user = data.user || data
      store.currentUser.name = user.name || user.username || loginAccount.trim()
      store.currentUser.role = user.roleKey || user.role || 'admin'
      store.currentUser.permissions = roleConfig()[store.currentUser.role] ? roleConfig()[store.currentUser.role].permKeys.map(k => t(k)) : roleConfig().admin.permKeys.map(k => t(k))
      store.currentUser.level = (roleConfig()[store.currentUser.role] || roleConfig().admin).level
      store.currentUser.phone = user.phone || ''
      enterApp()
      return { success: true }
    } catch (err) {
      return { success: false, error: err.response?.data?.message || t('toast.loginFailed') }
    }
  }

  async function handleRegister(username, regName, regPhone, regPassword, selectedRole) {
    try {
      const res = await api.register(username.trim(), regPassword, regName.trim(), regPhone.trim(), selectedRole)
      const data = res.data?.data || res.data
      const token = data.accessToken || data.token
      if (token) {
        localStorage.setItem('token', token)
        if (data.refreshToken) localStorage.setItem('refreshToken', data.refreshToken)
      }
      store.currentUser.name = regName.trim()
      store.currentUser.role = selectedRole
      store.currentUser.permissions = roleConfig[selectedRole].permKeys.map(k => t(k))
      store.currentUser.level = roleConfig[selectedRole].level
      store.currentUser.phone = regPhone.trim()
      showToast(t('toast.registerSuccess'), t('toast.registerSuccessDetail', { name: store.currentUser.name }))
      enterApp()
      return { success: true }
    } catch (err) {
      if (err.response?.data?.message?.includes('已存在') || err.response?.data?.message?.includes('已注册')) {
        return { success: false, error: t('toast.usernameExists'), field: 'username' }
      }
      return { success: false, error: err.response?.data?.message || t('toast.registerFailed') }
    }
  }

  function enterApp(addMsgFn, sceneChipsRef, renderSceneFn) {
    store.showLogin = false
    if (renderSceneFn) renderSceneFn()
    loadVehiclesFromBackend()
    loadAlertsFromBackend()
    loadCompanyInfo()
    ws.connect()
    if (addMsgFn) {
      setTimeout(() => {
        store.curTab = 'chat'
        setTimeout(() => {
          addMsgFn(`<div class="plan-card" style="border-left:3px solid var(--blue)"><div class="plan-header"><div class="plan-header-icon" style="background:linear-gradient(135deg,#4a9eff,#6366f1)">🤖</div><div class="plan-header-text"><div class="plan-title">${t('chat.welcome.title')}</div><div class="plan-date">${t('chat.welcome.subtitle')}</div></div></div><div class="plan-section"><div class="plan-section-title">${t('chat.welcome.capabilities')}</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:6px"><div class="plan-time-item" style="flex-direction:column;padding:10px"><span style="font-size:18px">📋</span><span style="font-size:11px;text-align:center">${t('chat.welcome.fleetStatus')}</span></div><div class="plan-time-item" style="flex-direction:column;padding:10px"><span style="font-size:18px">🔋</span><span style="font-size:11px;text-align:center">${t('chat.welcome.charge')}</span></div><div class="plan-time-item" style="flex-direction:column;padding:10px"><span style="font-size:18px">📊</span><span style="font-size:11px;text-align:center">${t('chat.welcome.opsData')}</span></div><div class="plan-time-item" style="flex-direction:column;padding:10px"><span style="font-size:18px">📅</span><span style="font-size:11px;text-align:center">${t('chat.welcome.plan')}</span></div></div></div><div class="plan-section"><div class="plan-section-title">${t('chat.welcome.howto')}</div><div style="display:flex;flex-direction:column;gap:6px"><div class="plan-time-item"><span class="plan-time-badge" style="background:rgba(74,158,255,0.12);color:var(--blue);border-color:rgba(74,158,255,0.2)">1</span><span class="plan-time-task">${t('chat.welcome.step1')}</span></div><div class="plan-time-item"><span class="plan-time-badge" style="background:rgba(192,132,252,0.12);color:var(--purple);border-color:rgba(192,132,252,0.2)">2</span><span class="plan-time-task">${t('chat.welcome.step2')}</span></div><div class="plan-time-item"><span class="plan-time-badge" style="background:rgba(74,222,128,0.12);color:var(--green);border-color:rgba(74,222,128,0.2)">3</span><span class="plan-time-task">${t('chat.welcome.step3')}</span></div></div></div><div class="plan-alert-box ok"><span class="plan-alert-icon">🦞</span><span class="plan-alert-text">${t('chat.welcome.ready')}</span></div></div>`, 'ai')
        }, 400)
      }, 500)
    }
  }

  function handleLogout() {
    store.showLogin = true
    localStorage.removeItem('token')
    localStorage.removeItem('refreshToken')
    ws.disconnect()
  }

  async function checkAPIHealth() {
    try {
      const res = await fetch('/api/health')
      const data = await res.json()
      if (data.status === 'ok') {
        showToast(t('toast.apiStatus'), t('toast.apiAvailable'))
      } else if (data.status === 'partial') {
        showToast(t('toast.apiStatus'), data.message || t('toast.apiPartial'))
      } else {
        showToast(t('toast.apiStatus'), t('toast.apiError'))
      }
    } catch (e) {
      showToast(t('toast.apiStatus'), t('toast.backendNotStarted'))
    }
  }

  return { handleLogin, handleRegister, handleLogout, enterApp, checkAPIHealth }
}
