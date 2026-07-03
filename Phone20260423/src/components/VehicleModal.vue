<template>
  <div class="modal-overlay" :class="{ show: visible }" @click.self="$emit('close')">
    <div class="modal-sheet" role="dialog" aria-modal="true" :aria-label="t('vehicle.title')">
      <div class="modal-handle"></div>
      <div class="modal-title">{{ t('vehicle.title') }}</div>

      <!-- List view -->
      <template v-if="modalView === 'list'">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px">
          <span style="font-size:13px;color:var(--text2)">{{ t('vehicle.totalCount', { count: store.vehicles.length }) }}</span>
          <button style="padding:6px 14px;border-radius:10px;border:none;background:rgba(74,158,255,0.15);color:var(--blue);font-size:12px;font-weight:600;cursor:pointer;font-family:inherit" @click="showAddForm">{{ t('vehicle.add') }}</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:6px">
          <div v-for="(v, i) in store.vehicles" :key="v.id" style="display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:12px;background:rgba(255,255,255,0.04);border:0.5px solid rgba(255,255,255,0.06)">
            <div :style="{width:'8px',height:'8px',borderRadius:'50%',background:v.status==='idle'?'var(--green)':v.status==='busy'?'var(--blue)':v.status==='charge'?'var(--orange)':'var(--red)',flexShrink:0}"></div>
            <div style="flex:1">
              <div style="font-size:13px;font-weight:600">{{ v.id }} <span style="font-size:11px;color:var(--text3)">{{ v.type }}</span></div>
              <div style="font-size:11px;color:var(--text3)">{{ v.loc }} · {{ statusText(v.status) }} · {{ v.battery }}%</div>
            </div>
            <button style="padding:4px 10px;border-radius:8px;border:0.5px solid rgba(255,255,255,0.1);background:rgba(255,255,255,0.06);color:var(--text2);font-size:11px;cursor:pointer;font-family:inherit" @click="openEdit(i)">{{ t('vehicle.edit') }}</button>
          </div>
        </div>
      </template>

      <!-- Add view -->
      <template v-if="modalView === 'add'">
        <div class="form-group"><label class="form-label">{{ t('vehicle.id') }}</label><input class="form-input" v-model="vehicleForm.id"></div>
        <div class="form-group"><label class="form-label">{{ t('vehicle.type') }}</label><input class="form-input" v-model="vehicleForm.type"></div>
        <div class="form-group"><label class="form-label">{{ t('vehicle.location') }}</label><input class="form-input" v-model="vehicleForm.loc" :placeholder="t('vehicle.locationPlaceholder')"></div>
        <div style="display:flex;gap:8px;margin-top:12px">
          <button class="login-btn" style="flex:1" @click="addVehicle">{{ t('vehicle.addBtn') }}</button>
          <button style="flex:1;padding:14px;border-radius:14px;border:0.5px solid rgba(255,255,255,0.1);background:rgba(255,255,255,0.06);color:var(--text2);font-size:15px;font-weight:600;cursor:pointer;font-family:inherit" @click="modalView='list'">{{ t('vehicle.cancel') }}</button>
        </div>
      </template>

      <!-- Edit view -->
      <template v-if="modalView === 'edit'">
        <div class="form-group"><label class="form-label">{{ t('vehicle.id') }}</label><input class="form-input" :value="store.vehicles[editIdx]?.id" disabled></div>
        <div class="form-group"><label class="form-label">{{ t('vehicle.type') }}</label><input class="form-input" v-model="vehicleForm.type"></div>
        <div class="form-group"><label class="form-label">{{ t('vehicle.location') }}</label><input class="form-input" v-model="vehicleForm.loc"></div>
        <div class="form-group"><label class="form-label">{{ t('vehicle.battery') }}</label><input class="form-input" v-model="vehicleForm.battery" type="number" min="0" max="100"></div>
        <div style="display:flex;gap:8px;margin-top:12px">
          <button class="login-btn" style="flex:1" @click="saveEdit">{{ t('vehicle.save') }}</button>
          <button style="flex:1;padding:14px;border-radius:14px;border:0.5px solid rgba(248,113,113,0.2);background:rgba(248,113,113,0.08);color:var(--red);font-size:15px;font-weight:600;cursor:pointer;font-family:inherit" @click="deleteV">{{ t('vehicle.delete') }}</button>
        </div>
      </template>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { store } from '../store/index.js'
import { useFleet } from '../composables/useFleet.js'
import { t } from '../i18n/index.js'

defineProps({ visible: Boolean })
defineEmits(['close'])

const { vehicleForm, statusText, showAddVehicleForm, saveNewVehicle, saveEditVehicle, deleteVehicle: delVehicle, openEditVehicle } = useFleet()

const modalView = ref('list')
const editIdx = ref(-1)

function showAddForm() {
  showAddVehicleForm()
  modalView.value = 'add'
}

function openEdit(idx) {
  editIdx.value = idx
  openEditVehicle(idx)
  modalView.value = 'edit'
}

async function addVehicle() {
  const ok = await saveNewVehicle()
  if (ok) modalView.value = 'list'
}

async function saveEdit() {
  const ok = await saveEditVehicle(editIdx.value)
  if (ok) modalView.value = 'list'
}

async function deleteV() {
  await delVehicle(editIdx.value)
  modalView.value = 'list'
}
</script>
