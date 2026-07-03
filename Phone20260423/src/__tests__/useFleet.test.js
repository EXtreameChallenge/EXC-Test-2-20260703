import { describe, it, expect, vi, beforeEach } from 'vitest'
import { store } from '../store/index.js'

// Mock api.js
vi.mock('../api.js', () => ({
  getAllVehicles: vi.fn(),
  createVehicle: vi.fn(),
  updateVehicle: vi.fn(),
  deleteVehicle: vi.fn(),
  getAlerts: vi.fn(),
  getCompanyInfo: vi.fn(),
  updateCompanyInfo: vi.fn(),
  updateVehicleStatus: vi.fn()
}))

// Mock useToast
vi.mock('../composables/useToast.js', () => ({
  useToast: () => ({
    showToast: vi.fn(),
    toastVisible: { value: false },
    toastTitle: { value: '' },
    toastDetail: { value: '' }
  })
}))

import { useFleet } from '../composables/useFleet.js'
import * as api from '../api.js'

describe('useFleet', () => {
  let fleet

  beforeEach(() => {
    fleet = useFleet()
    store.vehicles.splice(0, store.vehicles.length)
    store.logs.splice(0, store.logs.length)
    store.companyInfo.name = 'QingClaw智行科技有限公司'
    store.companyInfo.address = '北京市海淀区中关村科技园'
    store.companyInfo.contact = '010-88888888'
    store.companyInfo.fleetSize = 12
    vi.clearAllMocks()
  })

  describe('statusText', () => {
    it('returns correct text for each status', () => {
      expect(fleet.statusText('idle')).toBe('待命')
      expect(fleet.statusText('busy')).toBe('配送中')
      expect(fleet.statusText('charge')).toBe('充电中')
      expect(fleet.statusText('fault')).toBe('故障')
    })

    it('returns fault text for unknown status', () => {
      expect(fleet.statusText('unknown')).toBe('故障')
    })
  })

  describe('battColor', () => {
    it('returns green for high battery', () => {
      expect(fleet.battColor(80)).toBe('var(--green)')
      expect(fleet.battColor(51)).toBe('var(--green)')
    })

    it('returns orange for medium battery', () => {
      expect(fleet.battColor(50)).toBe('var(--orange)')
      expect(fleet.battColor(21)).toBe('var(--orange)')
    })

    it('returns red for low battery', () => {
      expect(fleet.battColor(20)).toBe('var(--red)')
      expect(fleet.battColor(5)).toBe('var(--red)')
    })
  })

  describe('addLog', () => {
    it('prepends a log entry to store.logs', () => {
      fleet.addLog('test log', 'info')
      expect(store.logs.length).toBe(1)
      expect(store.logs[0].text).toBe('test log')
      expect(store.logs[0].type).toBe('info')
      expect(store.logs[0].time).toMatch(/^\d{2}:\d{2}$/)
    })

    it('prepends new logs at the beginning', () => {
      fleet.addLog('first', 'ok')
      fleet.addLog('second', 'warn')
      expect(store.logs[0].text).toBe('second')
      expect(store.logs[1].text).toBe('first')
    })
  })

  describe('loadVehiclesFromBackend', () => {
    it('loads vehicles from API response (data array)', async () => {
      api.getAllVehicles.mockResolvedValue({
        data: {
          data: [
            { id: 'DM-01', type: '小型', status: 'standby', battery: 80, location: 'A区', mileage: 100 },
            { id: 'DM-02', type: '中型', status: 'delivering', battery: 60, location: 'B区', mileage: 200 }
          ]
        }
      })

      await fleet.loadVehiclesFromBackend()
      expect(store.vehicles.length).toBe(2)
      expect(store.vehicles[0].id).toBe('DM-01')
      expect(store.vehicles[0].status).toBe('idle')
      expect(store.vehicles[0].battery).toBe(80)
      expect(store.vehicles[1].status).toBe('busy')
    })

    it('handles records-based response', async () => {
      api.getAllVehicles.mockResolvedValue({
        data: {
          records: [
            { id: 'DM-03', type: '大型', status: 'charging', battery: 30, location: 'C区', mileage: 500 }
          ]
        }
      })

      await fleet.loadVehiclesFromBackend()
      expect(store.vehicles.length).toBe(1)
      expect(store.vehicles[0].status).toBe('charge')
    })

    it('handles list-based response', async () => {
      api.getAllVehicles.mockResolvedValue({
        data: {
          list: [
            { id: 'DM-04', type: '小型', status: 'fault', battery: 10, location: 'D区', mileage: 50 }
          ]
        }
      })

      await fleet.loadVehiclesFromBackend()
      expect(store.vehicles.length).toBe(1)
      expect(store.vehicles[0].status).toBe('fault')
    })

    it('handles API error gracefully', async () => {
      api.getAllVehicles.mockRejectedValue(new Error('Network error'))
      await fleet.loadVehiclesFromBackend()
      expect(store.vehicles.length).toBe(0)
    })
  })

  describe('loadAlertsFromBackend', () => {
    it('loads alerts from API', async () => {
      api.getAlerts.mockResolvedValue({
        data: {
          data: {
            list: [
              { description: '电量低', level: 'high', createdAt: '2025-01-01T10:00:00' },
              { description: '正常', level: 'low', createdAt: '2025-01-01T11:00:00' }
            ]
          }
        }
      })

      await fleet.loadAlertsFromBackend()
      expect(store.logs.length).toBe(2)
      expect(store.logs[0].text).toBe('电量低')
      expect(store.logs[0].type).toBe('warn')
      expect(store.logs[1].type).toBe('ok')
    })

    it('handles API error gracefully', async () => {
      api.getAlerts.mockRejectedValue(new Error('Network error'))
      await fleet.loadAlertsFromBackend()
      // Should not throw
    })
  })

  describe('loadCompanyInfo', () => {
    it('updates company info from API', async () => {
      api.getCompanyInfo.mockResolvedValue({
        data: {
          data: {
            name: '新公司名',
            address: '新地址',
            contact: '010-99999999',
            fleetSize: 20
          }
        }
      })

      await fleet.loadCompanyInfo()
      expect(store.companyInfo.name).toBe('新公司名')
      expect(store.companyInfo.address).toBe('新地址')
      expect(store.companyInfo.contact).toBe('010-99999999')
      expect(store.companyInfo.fleetSize).toBe(20)
    })

    it('handles API error gracefully', async () => {
      api.getCompanyInfo.mockRejectedValue(new Error('Network error'))
      await fleet.loadCompanyInfo()
      expect(store.companyInfo.name).toBe('QingClaw智行科技有限公司')
    })
  })

  describe('saveNewVehicle', () => {
    it('validates empty id', async () => {
      fleet.vehicleForm.id = '  '
      const result = await fleet.saveNewVehicle()
      expect(result).toBe(false)
    })

    it('validates duplicate id', async () => {
      store.vehicles.push({ id: 'DM-01', type: '小型', status: 'idle', battery: 100, loc: '' })
      fleet.vehicleForm.id = 'DM-01'
      const result = await fleet.saveNewVehicle()
      expect(result).toBe(false)
    })

    it('creates vehicle and reloads from backend', async () => {
      api.createVehicle.mockResolvedValue({})
      api.getAllVehicles.mockResolvedValue({
        data: {
          data: [
            { id: 'DM-01', type: '小型', status: 'standby', battery: 100, location: 'A区-1号点', mileage: 0 }
          ]
        }
      })
      fleet.vehicleForm.id = 'DM-01'
      fleet.vehicleForm.type = '小型'
      fleet.vehicleForm.loc = 'A区-1号点'
      fleet.vehicleForm.battery = 100

      const result = await fleet.saveNewVehicle()
      expect(result).toBe(true)
      expect(api.createVehicle).toHaveBeenCalled()
      expect(api.getAllVehicles).toHaveBeenCalled()
    })
  })

  describe('saveEditVehicle', () => {
    it('returns false for invalid index', async () => {
      const result = await fleet.saveEditVehicle(99)
      expect(result).toBe(false)
    })

    it('updates vehicle and reloads', async () => {
      store.vehicles.push({ id: 'DM-01', type: '小型', status: 'idle', battery: 80, loc: 'A区' })
      api.updateVehicle.mockResolvedValue({})
      api.getAllVehicles.mockResolvedValue({
        data: { data: [{ id: 'DM-01', type: '中型', status: 'standby', battery: 90, location: 'B区', mileage: 0 }] }
      })

      fleet.vehicleForm.type = '中型'
      fleet.vehicleForm.loc = 'B区'
      fleet.vehicleForm.battery = 90

      const result = await fleet.saveEditVehicle(0)
      expect(result).toBe(true)
      expect(api.updateVehicle).toHaveBeenCalledWith('DM-01', expect.objectContaining({ type: '中型' }))
    })
  })

  describe('deleteVehicle', () => {
    it('deletes vehicle via API and reloads', async () => {
      store.vehicles.push({ id: 'DM-01', type: '小型', status: 'idle', battery: 80, loc: 'A区' })
      api.deleteVehicle.mockResolvedValue({})
      api.getAllVehicles.mockResolvedValue({ data: { data: [] } })

      await fleet.deleteVehicle(0)
      expect(api.deleteVehicle).toHaveBeenCalledWith('DM-01')
    })

    it('removes locally on API failure', async () => {
      store.vehicles.push(
        { id: 'DM-01', type: '小型', status: 'idle', battery: 80, loc: 'A区' },
        { id: 'DM-02', type: '小型', status: 'idle', battery: 60, loc: 'B区' }
      )
      api.deleteVehicle.mockRejectedValue(new Error('Network error'))

      await fleet.deleteVehicle(0)
      expect(store.vehicles.length).toBe(1)
      expect(store.vehicles[0].id).toBe('DM-02')
    })
  })

  describe('saveCompanyInfo', () => {
    it('updates company info locally and via API', async () => {
      api.updateCompanyInfo.mockResolvedValue({})
      fleet.companyForm.name = '新公司'
      fleet.companyForm.address = '新地址'
      fleet.companyForm.contact = '010-11111111'
      fleet.companyForm.fleetSize = 30

      await fleet.saveCompanyInfo()
      expect(api.updateCompanyInfo).toHaveBeenCalled()
      expect(store.companyInfo.name).toBe('新公司')
    })

    it('falls back to existing values on empty form', async () => {
      api.updateCompanyInfo.mockResolvedValue({})
      fleet.companyForm.name = ''
      fleet.companyForm.address = ''
      fleet.companyForm.contact = ''
      fleet.companyForm.fleetSize = 0

      await fleet.saveCompanyInfo()
      expect(store.companyInfo.name).toBe('QingClaw智行科技有限公司')
    })
  })

  describe('openEditVehicle', () => {
    it('populates form from vehicle at index', () => {
      store.vehicles.push({ id: 'DM-01', type: '大型', status: 'idle', battery: 75, loc: 'X区' })
      fleet.openEditVehicle(0)
      expect(fleet.vehicleForm.type).toBe('大型')
      expect(fleet.vehicleForm.loc).toBe('X区')
      expect(fleet.vehicleForm.battery).toBe(75)
    })
  })

  describe('showAddVehicleForm', () => {
    it('generates next id and resets form', () => {
      store.vehicles.push({ id: 'DM-01' }, { id: 'DM-02' })
      fleet.showAddVehicleForm()
      expect(fleet.vehicleForm.id).toBe('DM-03')
      expect(fleet.vehicleForm.type).toBe('小型')
      expect(fleet.vehicleForm.loc).toBe('')
      expect(fleet.vehicleForm.battery).toBe(100)
    })
  })

  describe('openCompanyModal', () => {
    it('copies store data to form', () => {
      store.companyInfo.name = 'TestCompany'
      store.companyInfo.address = 'TestAddress'
      fleet.openCompanyModal()
      expect(fleet.companyForm.name).toBe('TestCompany')
      expect(fleet.companyForm.address).toBe('TestAddress')
    })
  })
})
