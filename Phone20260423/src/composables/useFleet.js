import { reactive } from 'vue'
import * as api from '../api.js'
import { store, toFrontendStatus, toBackendStatus, statusText as storeStatusText } from '../store/index.js'
import { useToast } from './useToast.js'
import { t } from '../i18n/index.js'

const vehicleForm = reactive({ id: '', type: '小型', loc: '', battery: 100 })
const companyForm = reactive({ name: '', address: '', contact: '', fleetSize: 0 })
const profileForm = reactive({ name: '', phone: '' })

export function useFleet() {
  const { showToast } = useToast()

  function statusText(s) { return storeStatusText(s) }
  function battColor(b) { return b > 50 ? 'var(--green)' : b > 20 ? 'var(--orange)' : 'var(--red)' }

  function addLog(text, type) {
    const d = new Date()
    const t = String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')
    store.logs.unshift({ time: t, text, type })
  }

  async function loadVehiclesFromBackend() {
    try {
      const res = await api.getAllVehicles()
      const raw = res.data
      let list = raw?.data ?? raw
      if (!Array.isArray(list)) {
        if (raw?.records) list = raw.records
        else if (raw?.list) list = raw.list
        else { return }
      }
      store.vehicles.splice(0, store.vehicles.length)
      list.forEach(v => {
        const fs = toFrontendStatus(v.status)
        store.vehicles.push({
          id: v.id || v.vehicleId || v.name || '',
          type: v.type || '小型',
          status: fs,
          battery: v.battery != null ? Math.round(Number(v.battery)) : 0,
          loc: v.location || v.loc || '',
          task: statusText(fs),
          todayKm: v.mileage ? Math.round(Number(v.mileage) % 100) : 0,
          todayOrders: v.todayOrders || 0,
          energyPer100km: v.type === '大型' ? 12.0 : v.type === '中型' ? 8.5 : 6.0,
          totalKm: v.mileage ? Math.round(Number(v.mileage)) : 0
        })
      })
    } catch (e) {
      showToast(t('toast.dataLoadFailed'), t('toast.dataLoadFailedDetail') + (e.response?.data?.message || e.message))
    }
  }

  async function loadAlertsFromBackend() {
    try {
      const res = await api.getAlerts({ page: 1, size: 10 })
      const list = res.data?.data?.list || res.data?.data?.records || res.data?.records || []
      if (Array.isArray(list) && list.length > 0) {
        store.logs.splice(0, store.logs.length)
        list.forEach(a => {
          const t = a.createdAt ? new Date(a.createdAt) : new Date()
          store.logs.push({
            time: String(t.getHours()).padStart(2, '0') + ':' + String(t.getMinutes()).padStart(2, '0'),
            text: a.description || a.message || a.title || '系统通知',
            type: a.level === 'critical' || a.level === 'high' ? 'warn' : a.level === 'medium' ? 'info' : 'ok'
          })
        })
      }
    } catch (e) {
      showToast(t('toast.alertLoadFailed'), t('toast.alertLoadFailedDetail'))
    }
  }

  async function loadCompanyInfo() {
    try {
      const res = await api.getCompanyInfo()
      const d = res.data?.data || res.data
      if (d) {
        store.companyInfo.name = d.name || store.companyInfo.name
        store.companyInfo.address = d.address || store.companyInfo.address
        store.companyInfo.contact = d.contact || store.companyInfo.contact
        store.companyInfo.fleetSize = d.fleetSize || store.companyInfo.fleetSize
      }
    } catch (e) { showToast(t('toast.companyLoadFailed'), t('toast.companyLoadFailedDetail')) }
  }

  async function saveNewVehicle() {
    if (!vehicleForm.id.trim()) { showToast(t('toast.error'), t('toast.vehicleIdRequired')); return false }
    if (store.vehicles.find(v => v.id === vehicleForm.id.trim())) { showToast(t('toast.error'), t('toast.vehicleIdExists')); return false }
    const newV = { id: vehicleForm.id.trim(), type: vehicleForm.type || '小型', status: 'standby', battery: 100, location: vehicleForm.loc.trim() || 'A区-1号点', mileage: 0 }
    try {
      await api.createVehicle(newV)
      await loadVehiclesFromBackend()
    } catch (e) { showToast(t('toast.saveFailed'), t('toast.saveFailedDetail')); return false }
    showToast(t('toast.addSuccess'), t('toast.addSuccessDetail', { id: vehicleForm.id.trim() }))
    return true
  }

  async function saveEditVehicle(editIdx) {
    const v = store.vehicles[editIdx]; if (!v) return false
    v.type = vehicleForm.type || v.type
    v.loc = vehicleForm.loc || v.loc
    v.battery = Math.min(100, Math.max(0, parseInt(vehicleForm.battery) || v.battery))
    try {
      await api.updateVehicle(v.id, { type: v.type, location: v.loc, battery: v.battery })
      await loadVehiclesFromBackend()
    } catch (e) { console.error('Failed to update vehicle:', e.message) }
    showToast(t('toast.saveSuccess'), t('toast.saveSuccessDetail', { id: v.id }))
    return true
  }

  async function deleteVehicle(editIdx) {
    const id = store.vehicles[editIdx]?.id
    if (id) {
      try {
        await api.deleteVehicle(id)
        await loadVehiclesFromBackend()
      } catch (e) { store.vehicles.splice(editIdx, 1) }
      showToast(t('toast.deleted'), t('toast.deletedDetail', { id }))
    }
  }

  async function saveCompanyInfo() {
    const data = {
      name: companyForm.name.trim() || store.companyInfo.name,
      address: companyForm.address.trim() || store.companyInfo.address,
      contact: companyForm.contact.trim() || store.companyInfo.contact,
      fleetSize: parseInt(companyForm.fleetSize) || store.companyInfo.fleetSize
    }
    try { await api.updateCompanyInfo(data) } catch (e) { console.error('Failed to update company info:', e.message) }
    Object.assign(store.companyInfo, data)
    showToast(t('toast.companySaved'), t('toast.companySavedDetail'))
  }

  function openEditVehicle(idx) {
    vehicleForm.type = store.vehicles[idx].type
    vehicleForm.loc = store.vehicles[idx].loc
    vehicleForm.battery = store.vehicles[idx].battery
  }

  function showAddVehicleForm() {
    vehicleForm.id = 'DM-' + String(store.vehicles.length + 1).padStart(2, '0')
    vehicleForm.type = '小型'
    vehicleForm.loc = ''
    vehicleForm.battery = 100
  }

  function openCompanyModal() {
    companyForm.name = store.companyInfo.name
    companyForm.address = store.companyInfo.address
    companyForm.contact = store.companyInfo.contact
    companyForm.fleetSize = store.companyInfo.fleetSize
  }

  return {
    vehicleForm, companyForm, profileForm,
    statusText, battColor, addLog,
    loadVehiclesFromBackend, loadAlertsFromBackend, loadCompanyInfo,
    saveNewVehicle, saveEditVehicle, deleteVehicle, saveCompanyInfo,
    openEditVehicle, showAddVehicleForm, openCompanyModal
  }
}
