import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'

vi.mock('../../api/index.js', () => ({
  getAllVehicles: vi.fn(),
  createVehicle: vi.fn(),
  updateVehicle: vi.fn(),
  updateVehicleStatus: vi.fn(),
  deleteVehicle: vi.fn(),
}))

vi.mock('../../utils/websocket.js', () => ({
  connectWebSocket: vi.fn(),
  disconnectWebSocket: vi.fn(),
  on: vi.fn(),
  off: vi.fn(),
}))

import { useVehicleStore } from '../../stores/vehicle'
import * as api from '../../api/index.js'
import * as ws from '../../utils/websocket.js'

const mockedApi = vi.mocked(api)
const mockedWs = vi.mocked(ws)

describe('useVehicleStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.clearAllMocks()
  })

  describe('initial state', () => {
    it('should initialize with mock vehicle data', () => {
      const store = useVehicleStore()
      expect(store.vehicleList.length).toBeGreaterThan(0)
      expect(store.filterStatus).toBe('all')
      expect(store.searchQuery).toBe('')
      expect(store.isLoading).toBe(false)
      expect(store.isOfflineMode).toBe(false)
      expect(store.wsConnected).toBe(false)
    })
  })

  describe('filteredVehicles', () => {
    it('should return all vehicles when filterStatus is "all"', () => {
      const store = useVehicleStore()
      store.filterStatus = 'all'
      store.searchQuery = ''
      expect(store.filteredVehicles.length).toBe(store.vehicleList.length)
    })

    it('should filter vehicles by status', () => {
      const store = useVehicleStore()
      store.filterStatus = 'standby'
      const standbyVehicles = store.filteredVehicles
      expect(standbyVehicles.length).toBeGreaterThan(0)
      standbyVehicles.forEach(v => {
        expect(v.status).toBe('standby')
      })
    })

    it('should filter vehicles by search query matching name', () => {
      const store = useVehicleStore()
      store.searchQuery = '无人车-001'
      const results = store.filteredVehicles
      expect(results.length).toBe(1)
      expect(results[0].id).toBe('V001')
    })

    it('should filter vehicles by search query matching id', () => {
      const store = useVehicleStore()
      store.searchQuery = 'V005'
      const results = store.filteredVehicles
      expect(results.length).toBe(1)
      expect(results[0].id).toBe('V005')
    })

    it('should filter vehicles by search query matching location', () => {
      const store = useVehicleStore()
      store.searchQuery = '充电站'
      const results = store.filteredVehicles
      expect(results.length).toBeGreaterThan(0)
      results.forEach(v => {
        expect(v.location.toLowerCase()).toContain('充电站')
      })
    })

    it('should combine status and search query filters', () => {
      const store = useVehicleStore()
      store.filterStatus = 'delivery'
      store.searchQuery = 'V002'
      const results = store.filteredVehicles
      expect(results.length).toBe(1)
      expect(results[0].id).toBe('V002')
      expect(results[0].status).toBe('delivery')
    })
  })

  describe('statusCounts', () => {
    it('should count vehicles by status', () => {
      const store = useVehicleStore()
      const counts = store.statusCounts
      expect(counts.standby).toBeGreaterThanOrEqual(0)
      expect(counts.delivery).toBeGreaterThanOrEqual(0)
      expect(counts.charging).toBeGreaterThanOrEqual(0)
      expect(counts.fault).toBeGreaterThanOrEqual(0)
      const total = counts.standby + counts.delivery + counts.charging + counts.fault
      expect(total).toBe(store.vehicleList.length)
    })
  })

  describe('getVehicleById', () => {
    it('should return a vehicle by id', () => {
      const store = useVehicleStore()
      const vehicle = store.getVehicleById('V001')
      expect(vehicle).toBeDefined()
      expect(vehicle!.id).toBe('V001')
    })

    it('should return undefined for non-existent id', () => {
      const store = useVehicleStore()
      const vehicle = store.getVehicleById('VXXX')
      expect(vehicle).toBeUndefined()
    })
  })

  describe('fetchVehicles', () => {
    it('should load vehicles from API and replace the list', async () => {
      const apiVehicles = [
        { id: 'API1', name: 'API-Vehicle-1', model: 'DM-B1', status: 'standby', battery: 90, mileage: 5000, location: 'Zone A', lastUpdate: '2024-06-01 10:00' },
        { id: 'API2', name: 'API-Vehicle-2', model: 'DM-B2', status: 'delivering', battery: 70, mileage: 12000, location: 'Zone B', lastUpdate: '2024-06-01 10:00' },
      ]
      mockedApi.getAllVehicles.mockResolvedValueOnce({ data: { data: apiVehicles } } as any)

      const store = useVehicleStore()
      await store.fetchVehicles()

      expect(store.vehicleList.length).toBe(2)
      expect(store.vehicleList[0].id).toBe('API1')
      expect(store.vehicleList[0].status).toBe('standby')
      expect(store.vehicleList[1].status).toBe('delivery') // delivering -> delivery
      expect(store.isOfflineMode).toBe(false)
    })

    it('should set isOfflineMode on API failure and keep mock data', async () => {
      mockedApi.getAllVehicles.mockRejectedValueOnce(new Error('Network error'))

      const store = useVehicleStore()
      const originalLength = store.vehicleList.length

      await store.fetchVehicles()

      expect(store.isOfflineMode).toBe(true)
      expect(store.vehicleList.length).toBe(originalLength)
    })

    it('should map backend status correctly', async () => {
      const apiVehicles = [
        { id: 'API1', status: 'idle', battery: '80.5', mileage: '1000.3' },
        { id: 'API2', status: 'busy', battery: '60', mileage: '2000' },
        { id: 'API3', status: 'charging', battery: '30', mileage: '3000' },
        { id: 'API4', status: 'fault', battery: '50', mileage: '4000' },
      ]
      mockedApi.getAllVehicles.mockResolvedValueOnce({ data: { data: apiVehicles } } as any)

      const store = useVehicleStore()
      await store.fetchVehicles()

      expect(store.vehicleList[0].status).toBe('standby')  // idle -> standby
      expect(store.vehicleList[1].status).toBe('delivery')  // busy -> delivery
      expect(store.vehicleList[2].status).toBe('charging')
      expect(store.vehicleList[3].status).toBe('fault')
    })

    it('should handle empty API response gracefully', async () => {
      mockedApi.getAllVehicles.mockResolvedValueOnce({ data: { data: [] } } as any)

      const store = useVehicleStore()

      await store.fetchVehicles()

      // Empty API response results in empty vehicle list
      expect(store.vehicleList.length).toBe(0)
      expect(store.isOfflineMode).toBe(false)
    })
  })

  describe('updateVehicleStatus', () => {
    it('should update vehicle status locally', async () => {
      mockedApi.updateVehicleStatus.mockResolvedValueOnce({ data: {} } as any)

      const store = useVehicleStore()
      const vehicle = store.vehicleList.find(v => v.id === 'V001')!
      expect(vehicle.status).toBe('standby')

      await store.updateVehicleStatus('V001', 'delivery')

      expect(vehicle.status).toBe('delivery')
      expect(vehicle.lastUpdate).toBeTruthy()
    })

    it('should revert local update on API failure', async () => {
      mockedApi.updateVehicleStatus.mockRejectedValueOnce(new Error('API error'))

      const store = useVehicleStore()
      const originalStatus = store.vehicleList.find(v => v.id === 'V001')!.status

      try {
        await store.updateVehicleStatus('V001', 'charging')
      } catch {
        // Expected to throw
      }

      // Status should be reverted to original on API failure
      const vehicle = store.vehicleList.find(v => v.id === 'V001')!
      expect(vehicle.status).toBe(originalStatus)
    })
  })

  describe('addVehicle', () => {
    it('should call API createVehicle and refetch vehicles', async () => {
      mockedApi.createVehicle.mockResolvedValueOnce({ data: { id: 'NEW1' } } as any)
      mockedApi.getAllVehicles.mockResolvedValueOnce({ data: { data: [] } } as any)

      const store = useVehicleStore()
      const result = await store.addVehicle({ name: 'New Vehicle', model: 'DM-A3' })

      expect(mockedApi.createVehicle).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'New Vehicle', model: 'DM-A3' })
      )
      expect(mockedApi.getAllVehicles).toHaveBeenCalled()
    })
  })

  describe('removeVehicle', () => {
    it('should call API deleteVehicle and refetch vehicles', async () => {
      mockedApi.deleteVehicle.mockResolvedValueOnce({ data: {} } as any)
      mockedApi.getAllVehicles.mockResolvedValueOnce({ data: { data: [] } } as any)

      const store = useVehicleStore()
      await store.removeVehicle('V001')

      expect(mockedApi.deleteVehicle).toHaveBeenCalledWith('V001')
      expect(mockedApi.getAllVehicles).toHaveBeenCalled()
    })
  })

  describe('WebSocket handling', () => {
    it('should register vehicle-update handler on initWebSocket', () => {
      const store = useVehicleStore()
      store.initWebSocket()

      expect(mockedWs.on).toHaveBeenCalledWith('vehicle-update', expect.any(Function))
      expect(mockedWs.connectWebSocket).toHaveBeenCalled()
    })

    it('should update vehicle status on WebSocket message for known vehicle', () => {
      const store = useVehicleStore()
      store.initWebSocket()

      const wsHandler = mockedWs.on.mock.calls.find((c: any[]) => c[0] === 'vehicle-update')?.[1] as Function
      expect(wsHandler).toBeDefined()

      // Reset V001 status (mock objects are shared by reference across tests)
      const vehicle = store.vehicleList.find(v => v.id === 'V001')!
      vehicle.status = 'standby'

      wsHandler({ vehicleId: 'V001', status: 'charging' })

      expect(vehicle.status).toBe('charging')
    })

    it('should refetch vehicles when WebSocket message has unknown vehicleId', () => {
      const store = useVehicleStore()
      store.initWebSocket()

      const wsHandler = mockedWs.on.mock.calls.find((c: any[]) => c[0] === 'vehicle-update')?.[1] as Function

      mockedApi.getAllVehicles.mockResolvedValueOnce({ data: { data: [] } } as any)
      wsHandler({ vehicleId: 'UNKNOWN', status: 'standby' })

      expect(mockedApi.getAllVehicles).toHaveBeenCalled()
    })

    it('should ignore WebSocket messages with no data or no vehicleId', () => {
      const store = useVehicleStore()
      store.initWebSocket()

      const wsHandler = mockedWs.on.mock.calls.find((c: any[]) => c[0] === 'vehicle-update')?.[1] as Function

      const originalLength = store.vehicleList.length
      wsHandler(null)
      wsHandler({})
      wsHandler({ status: 'charging' })

      expect(store.vehicleList.length).toBe(originalLength)
    })

    it('should cleanup WebSocket on cleanupWebSocket', () => {
      const store = useVehicleStore()
      store.initWebSocket()
      store.cleanupWebSocket()

      expect(mockedWs.off).toHaveBeenCalledWith('vehicle-update', expect.any(Function))
      expect(mockedWs.disconnectWebSocket).toHaveBeenCalled()
      expect(store.wsConnected).toBe(false)
    })
  })
})
