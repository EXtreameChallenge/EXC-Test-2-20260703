<template>
  <div class="security-modal" :class="{ show: visible }">
    <div class="security-content">
      <div class="security-icon">🔐</div>
      <div class="security-title">{{ t('security.title') }}</div>
      <div class="security-sub">{{ subtitle }}</div>
      <div>
        <div v-for="(check, i) in checks" :key="i" class="security-check">
          <div class="security-check-icon">{{ check.passed ? '✅' : '⏳' }}</div>
          <div class="security-check-text">
            <div class="security-check-label">{{ check.label }}</div>
            <div class="security-check-detail">{{ check.detail }}</div>
          </div>
        </div>
      </div>
      <button class="security-btn" :disabled="btnDisabled" @click="$emit('confirm')">{{ btnDisabled ? t('security.verifying') : t('security.confirm') }}</button>
    </div>
  </div>
</template>

<script setup>
import { t } from '../i18n/index.js'

defineProps({
  visible: Boolean,
  subtitle: String,
  checks: { type: Array, default: () => [] },
  btnDisabled: Boolean
})
defineEmits(['confirm'])
</script>
