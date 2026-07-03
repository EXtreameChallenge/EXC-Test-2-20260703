<template>
  <div class="modal-overlay" :class="{ show: visible }" @click.self="$emit('close')">
    <div class="modal-sheet" role="dialog" aria-modal="true" :aria-label="t('company.title')">
      <div class="modal-handle"></div>
      <div class="modal-title">{{ t('company.title') }}</div>
      <div class="form-group"><label class="form-label">{{ t('company.name') }}</label><input class="form-input" v-model="form.name"></div>
      <div class="form-group"><label class="form-label">{{ t('company.address') }}</label><input class="form-input" v-model="form.address"></div>
      <div class="form-group"><label class="form-label">{{ t('company.contact') }}</label><input class="form-input" v-model="form.contact"></div>
      <div class="form-group"><label class="form-label">{{ t('company.fleetSize') }}</label><input class="form-input" v-model="form.fleetSize" type="number"></div>
      <button class="login-btn" style="margin-top:12px" @click="save">{{ t('company.save') }}</button>
    </div>
  </div>
</template>

<script setup>
import { useFleet } from '../composables/useFleet.js'
import { t } from '../i18n/index.js'

defineProps({ visible: Boolean })
defineEmits(['close'])

const { companyForm: form, saveCompanyInfo } = useFleet()

async function save() {
  await saveCompanyInfo()
}
</script>
