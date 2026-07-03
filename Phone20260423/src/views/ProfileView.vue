<template>
  <div class="page" :class="{ active: store.curTab === 'profile' }">
    <div class="profile-header">
      <div class="profile-avatar" :style="store.currentUser.avatar ? { background: `url('${store.currentUser.avatar}') center/cover` } : {}" @click="triggerAvatarUpload">
        <template v-if="!store.currentUser.avatar">{{ store.currentUser.name.charAt(0) }}</template>
        <div class="profile-avatar-edit">📷</div>
      </div>
      <input ref="avatarInputRef" type="file" accept="image/png,image/jpeg,image/gif,image/webp" style="display:none" @change="handleAvatarChange">
      <div class="profile-name">{{ store.currentUser.name }}</div>
      <div class="profile-role">{{ currentRoleLabel }} · {{ store.currentUser.level }}</div>
    </div>
    <div class="profile-section">
      <div class="profile-section-title">{{ t('profile.personalInfo') }}</div>
      <div class="profile-card">
        <div class="profile-item" @click="showEditProfile"><div class="profile-item-icon blue">👤</div><div class="profile-item-text"><div class="profile-item-label">{{ t('profile.personalData') }}</div><div class="profile-item-desc">{{ t('profile.personalDataDesc') }}</div></div><div class="profile-item-arrow">›</div></div>
        <div class="profile-item" @click="showPermissions"><div class="profile-item-icon green">🔐</div><div class="profile-item-text"><div class="profile-item-label">{{ t('profile.permissions') }}</div><div class="profile-item-desc">{{ t('profile.permissionsDesc', { count: currentPermissions.length }) }}</div></div><div class="profile-item-arrow">›</div></div>
        <div class="profile-item"><div class="profile-item-icon purple">🔑</div><div class="profile-item-text"><div class="profile-item-label">{{ t('profile.changePassword') }}</div><div class="profile-item-desc">{{ t('profile.changePasswordDesc') }}</div></div><div class="profile-item-arrow">›</div></div>
      </div>
    </div>
    <div class="profile-section">
      <div class="profile-section-title">{{ t('profile.businessMgmt') }}</div>
      <div class="profile-card">
        <div class="profile-item" @click="$emit('open-vehicle-modal')"><div class="profile-item-icon orange">🚗</div><div class="profile-item-text"><div class="profile-item-label">{{ t('profile.vehicleMgmt') }}</div><div class="profile-item-desc">{{ t('profile.vehicleMgmtDesc') }}</div></div><div class="profile-item-arrow">›</div></div>
        <div class="profile-item" @click="$emit('open-company-modal')"><div class="profile-item-icon cyan">🏭</div><div class="profile-item-text"><div class="profile-item-label">{{ t('profile.companyInfo') }}</div><div class="profile-item-desc">{{ t('profile.companyInfoDesc') }}</div></div><div class="profile-item-arrow">›</div></div>
        <div class="profile-item" @click="showSecurityLog"><div class="profile-item-icon red">📋</div><div class="profile-item-text"><div class="profile-item-label">{{ t('profile.opsLog') }}</div><div class="profile-item-desc">{{ t('profile.opsLogDesc') }}</div></div><div class="profile-item-arrow">›</div></div>
      </div>
    </div>
    <div class="profile-section">
      <div class="profile-section-title">{{ t('profile.system') }}</div>
      <div class="profile-card">
        <div class="profile-item" @click="showApiInfo"><div class="profile-item-icon blue">⚡</div><div class="profile-item-text"><div class="profile-item-label">{{ t('profile.apiStatus') }}</div><div class="profile-item-desc">{{ t('profile.apiStatusDesc') }}</div></div><div class="profile-item-arrow">›</div></div>
        <div class="profile-item" @click="showAbout"><div class="profile-item-icon blue">ℹ️</div><div class="profile-item-text"><div class="profile-item-label">{{ t('profile.about') }}</div><div class="profile-item-desc">{{ t('profile.aboutDesc') }}</div></div><div class="profile-item-arrow">›</div></div>
      </div>
    </div>
    <button class="logout-btn" @click="$emit('logout')">{{ t('profile.logout') }}</button>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { store, currentRoleLabel, currentPermissions } from '../store/index.js'
import { useToast } from '../composables/useToast.js'
import { useAuth } from '../composables/useAuth.js'
import { t } from '../i18n/index.js'

const emit = defineEmits(['logout', 'open-vehicle-modal', 'open-company-modal', 'show-profile-modal', 'show-info-modal'])

const { showToast } = useToast()
const { checkAPIHealth } = useAuth()

const avatarInputRef = ref(null)

function triggerAvatarUpload() { avatarInputRef.value?.click() }

function handleAvatarChange(e) {
  const file = e.target.files[0]
  if (!file) return
  if (file.size > 5 * 1024 * 1024) { showToast(t('toast.fileTooLarge'), t('toast.fileTooLargeDetail')); return }
  const reader = new FileReader()
  reader.onload = (ev) => { store.currentUser.avatar = ev.target.result; showToast(t('toast.avatarUpdated'), file.name) }
  reader.readAsDataURL(file)
  e.target.value = ''
}

function showEditProfile() {
  emit('show-profile-modal', { name: store.currentUser.name, phone: store.currentUser.phone || '' })
}

function showPermissions() {
  const rc = (store.currentUser.role === 'admin' ? { label: t('role.admin'), level: t('role.adminLevel') } : { label: t('role.operator'), level: t('role.operatorLevel') })
  const allPerms = [t('perm.fleetMgmt'),t('perm.taskDispatch'),t('perm.energyMgmt'),t('perm.opsAnalysis'),t('perm.aiAgent'),t('perm.faultMgmt'),t('perm.vehicleMgmt'),t('perm.systemSettings'),t('perm.vehicleOps'),t('perm.viewStatus')]
  const html = `<div style="margin-bottom:12px;font-size:13px;color:var(--text2)">当前身份：<strong style="color:var(--blue)">${rc.label}</strong>（${rc.level}）</div><div style="display:flex;flex-direction:column;gap:6px">${allPerms.map(p => { const has = currentPermissions.value.includes(p); return `<div style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-radius:10px;background:rgba(255,255,255,0.04);border:0.5px solid rgba(255,255,255,0.06)"><span style="font-size:13px">${p}</span><span style="font-size:12px;font-weight:600;color:${has?'var(--green)':'var(--text3)'}">${has?t('perm.authorized'):t('perm.unauthorized')}</span></div>` }).join('')}</div>`
  emit('show-info-modal', { title: '🔐 ' + t('profile.permissions'), content: html })
}

function showSecurityLog() {
  const html = `<div style="display:flex;flex-direction:column;gap:6px">${store.logs.slice(0, 10).map(l => `<div style="display:flex;align-items:center;gap:8px;padding:8px 10px;border-radius:8px;background:rgba(255,255,255,0.04)"><div style="width:6px;height:6px;border-radius:50%;background:var(--${l.type==='ok'?'green':l.type==='warn'?'orange':'blue'});flex-shrink:0"></div><span style="flex:1;font-size:12px">${l.text}</span><span style="font-size:11px;color:var(--text3)">${l.time}</span></div>`).join('')}</div>`
  emit('show-info-modal', { title: '📋 ' + t('profile.opsLog'), content: html })
}

function showApiInfo() {
  const html = `<div style="display:flex;flex-direction:column;gap:8px"><div style="display:flex;align-items:center;gap:10px;padding:12px;border-radius:12px;background:rgba(74,158,255,0.08);border:0.5px solid rgba(74,158,255,0.15)"><div style="font-size:28px">⚡</div><div><div style="font-size:15px;font-weight:700">GLM-4-Flash</div><div style="font-size:12px;color:var(--text3)">智谱AI 高性能对话模型</div></div></div><div style="padding:10px 12px;border-radius:10px;background:rgba(255,255,255,0.04);border:0.5px solid rgba(255,255,255,0.06)"><div style="display:flex;justify-content:space-between;padding:6px 0;font-size:13px"><span style="color:var(--text2)">模型</span><span style="font-weight:600">glm-4-flash</span></div><div style="display:flex;justify-content:space-between;padding:6px 0;font-size:13px;border-top:0.5px solid rgba(255,255,255,0.06)"><span style="color:var(--text2)">最大Token</span><span style="font-weight:600">131,072</span></div><div style="display:flex;justify-content:space-between;padding:6px 0;font-size:13px;border-top:0.5px solid rgba(255,255,255,0.06)"><span style="color:var(--text2)">用途</span><span style="font-weight:600;color:var(--blue)">对话理解·任务拆解</span></div></div></div>`
  emit('show-info-modal', { title: '⚡ ' + t('toast.apiStatus'), content: html })
  checkAPIHealth()
}

function showAbout() {
  const html = `<div style="display:flex;flex-direction:column;align-items:center;gap:10px;padding:8px 0"><div style="width:56px;height:56px;border-radius:16px;background:linear-gradient(135deg,#ef4444,#f97316);display:flex;align-items:center;justify-content:center;font-size:28px;box-shadow:0 4px 16px rgba(239,68,68,0.3)">🦞</div><div style="font-size:20px;font-weight:700">QingClaw</div><div style="font-size:12px;color:var(--text3)">OpenClaw · 版本 1.0.0</div></div>`
  emit('show-info-modal', { title: '🦞 ' + t('profile.about'), content: html })
}
</script>
