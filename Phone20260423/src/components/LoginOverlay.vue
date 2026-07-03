<template>
  <div class="login-page" :class="{ hidden: !visible }">
    <div class="bg-animate"></div>
    <div class="orb orb-1"></div>
    <div class="orb orb-2"></div>
    <div class="noise-overlay"></div>
    <div class="login-logo">🦞</div>
    <div class="login-title">{{ t('login.title') }}</div>
    <div class="login-sub">{{ t('login.subtitle') }}</div>
    <div class="login-form">
      <template v-if="!isRegisterMode">
        <div class="form-group">
          <label class="form-label">{{ t('login.username') }}</label>
          <input class="form-input" :class="{ error: loginAccountErr }" v-model="loginAccount" type="text" :placeholder="t('login.usernamePlaceholder')" autocomplete="username" :aria-label="t('login.username')">
          <div class="form-error" :class="{ show: loginAccountErr }">{{ loginAccountErr }}</div>
        </div>
        <div class="form-group">
          <label class="form-label">{{ t('login.password') }}</label>
          <input class="form-input" :class="{ error: loginPasswordErr }" v-model="loginPassword" type="password" :placeholder="t('login.passwordPlaceholder')" autocomplete="current-password" :aria-label="t('login.password')" @keydown.enter="handleAuth">
          <div class="form-error" :class="{ show: loginPasswordErr }">{{ loginPasswordErr }}</div>
        </div>
      </template>
      <template v-else>
        <div class="form-group">
          <label class="form-label">{{ t('login.username') }}</label>
          <input class="form-input" :class="{ error: regUsernameErr }" v-model="regUsername" type="text" :placeholder="t('login.usernamePlaceholderReg')" autocomplete="username" :aria-label="t('login.username')">
          <div class="form-error" :class="{ show: regUsernameErr }">{{ regUsernameErr }}</div>
        </div>
        <div class="form-group">
          <label class="form-label">{{ t('login.name') }}</label>
          <input class="form-input" :class="{ error: regNameErr }" v-model="regName" type="text" :placeholder="t('login.namePlaceholder')" :aria-label="t('login.name')">
          <div class="form-error" :class="{ show: regNameErr }">{{ regNameErr }}</div>
        </div>
        <div class="form-group">
          <label class="form-label">{{ t('login.phone') }}</label>
          <input class="form-input" :class="{ error: regPhoneErr }" v-model="regPhone" type="tel" :placeholder="t('login.phonePlaceholder')" maxlength="11" :aria-label="t('login.phone')">
          <div class="form-error" :class="{ show: regPhoneErr }">{{ regPhoneErr }}</div>
        </div>
        <div class="form-group">
          <label class="form-label">{{ t('login.password') }}</label>
          <input class="form-input" :class="{ error: regPasswordErr }" v-model="regPassword" type="password" :placeholder="t('login.passwordMin')" :aria-label="t('login.password')">
          <div class="form-error" :class="{ show: regPasswordErr }">{{ regPasswordErr }}</div>
        </div>
        <div class="form-group">
          <label class="form-label">{{ t('login.selectRole') }}</label>
          <div class="role-selector">
            <div v-for="role in roleOptions" :key="role.value" class="role-option" :class="{ selected: selectedRole === role.value }" @click="selectedRole = role.value">
              <div class="role-icon">{{ role.icon }}</div>
              <div class="role-name">{{ role.name }}</div>
              <div class="role-desc">{{ role.desc }}</div>
            </div>
          </div>
        </div>
      </template>
      <button class="login-btn" @click="handleAuth">{{ isRegisterMode ? t('login.register') : t('login.login') }}</button>
      <div class="login-switch">
        <template v-if="!isRegisterMode">{{ t('login.noAccount') }}<a @click="toggleAuthMode">{{ t('login.registerNow') }}</a></template>
        <template v-else>{{ t('login.hasAccount') }}<a @click="toggleAuthMode">{{ t('login.backToLogin') }}</a></template>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { roleOptions } from '../store/index.js'
import { useAuth } from '../composables/useAuth.js'
import { t } from '../i18n/index.js'

defineProps({ visible: Boolean })

const { handleLogin, handleRegister } = useAuth()

const isRegisterMode = ref(false)
const selectedRole = ref('operator')
const loginAccount = ref('')
const loginPassword = ref('')
const loginAccountErr = ref('')
const loginPasswordErr = ref('')
const regUsername = ref('')
const regName = ref('')
const regPhone = ref('')
const regPassword = ref('')
const regUsernameErr = ref('')
const regNameErr = ref('')
const regPhoneErr = ref('')
const regPasswordErr = ref('')

function clearFormErrors() {
  loginAccountErr.value = ''
  loginPasswordErr.value = ''
  regUsernameErr.value = ''
  regNameErr.value = ''
  regPhoneErr.value = ''
  regPasswordErr.value = ''
}

function toggleAuthMode() {
  isRegisterMode.value = !isRegisterMode.value
  clearFormErrors()
}

async function handleAuth() {
  clearFormErrors()
  if (isRegisterMode.value) {
    let valid = true
    if (!regUsername.value.trim()) { regUsernameErr.value = t('login.error.usernameRequired'); valid = false }
    if (regUsername.value.trim().length < 3) { regUsernameErr.value = t('login.error.usernameMin'); valid = false }
    if (!regName.value.trim()) { regNameErr.value = t('login.error.nameRequired'); valid = false }
    if (!/^1\d{10}$/.test(regPhone.value.trim())) { regPhoneErr.value = t('login.error.phoneInvalid'); valid = false }
    if (regPassword.value.length < 8) { regPasswordErr.value = t('login.error.passwordMin'); valid = false }
    if (!valid) return
    await handleRegister(regUsername.value, regName.value, regPhone.value, regPassword.value, selectedRole.value)
  } else {
    let valid = true
    if (!loginAccount.value.trim()) { loginAccountErr.value = t('login.error.accountRequired'); valid = false }
    if (!loginPassword.value) { loginPasswordErr.value = t('login.error.passwordRequired'); valid = false }
    if (!valid) return
    const result = await handleLogin(loginAccount.value, loginPassword.value)
    if (!result.success) {
      loginAccountErr.value = result.error || t('login.error.wrongCredentials')
    }
  }
}
</script>
