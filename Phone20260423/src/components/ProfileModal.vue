<template>
  <div class="modal-overlay" :class="{ show: visible }" @click.self="$emit('close')">
    <div class="modal-sheet" role="dialog" aria-modal="true" :aria-label="t('profileModal.title')">
      <div class="modal-handle"></div>
      <div class="modal-title">{{ t('profileModal.title') }}</div>
      <div class="form-group"><label class="form-label">{{ t('profileModal.name') }}</label><input class="form-input" v-model="form.name"></div>
      <div class="form-group"><label class="form-label">{{ t('profileModal.phone') }}</label><input class="form-input" v-model="form.phone"></div>
      <div class="form-group"><label class="form-label">{{ t('profileModal.role') }}</label><input class="form-input" :value="currentRoleLabel" disabled></div>
      <div class="form-group"><label class="form-label">{{ t('profileModal.level') }}</label><input class="form-input" :value="store.currentUser.level" disabled></div>
      <button class="login-btn" style="margin-top:12px" @click="save">{{ t('profileModal.save') }}</button>
    </div>
  </div>
</template>

<script setup>
import { store, currentRoleLabel } from '../store/index.js'
import { useFleet } from '../composables/useFleet.js'
import { useToast } from '../composables/useToast.js'
import { t } from '../i18n/index.js'

defineProps({ visible: Boolean })
defineEmits(['close'])

const { profileForm: form } = useFleet()
const { showToast } = useToast()

function save() {
  if (form.name.trim()) store.currentUser.name = form.name.trim()
  if (form.phone.trim()) store.currentUser.phone = form.phone.trim()
  showToast(t('toast.profileSaved'), t('toast.profileSavedDetail'))
}
</script>
