import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { vehicles as mockVehicles } from '../data/mock'
import type { Vehicle, ApiResponse, PageResult } from '../api/types'
import * as api from '../api/index.js'
import { connectWebSocket, disconnectWebSocket, on as wsOn, off as wsOff } from '../utils/websocket.js'
import { ElMessage } from 'element-plus'
import { useAIAlertStore } from './aiAlert'

export const useVehicleStore = defineStore('vehicle', () => {
  const vehicleList = ref<Vehicle[]>([...mockVehicles])
  const filterStatus = ref<string>('all')
  const searchQuery = ref('')
  const isLoading = ref(false)
  const wsConnected = ref(false)
  const isOfflineMode = ref(false)
  const vehiclePositions = ref<Map<string, { lat: number; lng: number; taskId?: string; progress?: number }>>(new Map())

  const filteredVehicles = computed(() => {
    let result = vehicleList.value
    if (filterStatus.value !== 'all') {
      result = result.filter(v => v.status === filterStatus.value)
    }
    if (searchQuery.value) {
      const query = searchQuery.value.toLowerCase()
      result = result.filter(v =>
        v.name.toLowerCase().includes(query) ||
        v.id.toLowerCase().includes(query) ||
        v.location.toLowerCase().includes(query)
      )
    }
    return result
  })

  const statusCounts = computed(() => {
    const counts = { standby: 0, delivery: 0, charging: 0, fault: 0 }
    vehicleList.value.forEach(v => {
      counts[v.status]++
    })
    return counts
  })

  const getVehicleById = (id: string) => {
    return vehicleList.value.find(v => v.id === id)
  }

  async function fetchVehicles() {
    isLoading.value = true
    try {
      const res = await api.getAllVehicles() as { data: ApiResponse<Vehicle[]> }
      const list = res.data?.data || res.data || []
      if (Array.isArray(list)) {
        // Build a lookup from mock data for coordinates
        // Support both "V001" and "V-001" ID formats
        const mockCoordMap: Record<string, { latitude: number; longitude: number; location: string }> = {}
        for (const mv of mockVehicles) {
          const m = mv as any
          if (m.latitude && m.longitude) {
            const entry = { latitude: m.latitude, longitude: m.longitude, location: m.location }
            mockCoordMap[m.id] = entry
            // Also index as V-XXX for backend compatibility
            if (m.id.startsWith('V') && !m.id.startsWith('V-')) {
              mockCoordMap['V-' + m.id.slice(1)] = entry
            }
          }
        }
        // DM-XX format coordinates (backend uses DM-01, mock uses V001)
        const dmCoordMap: Record<string, { latitude: number; longitude: number; location: string }> = {
          'DM-01': { latitude: 36.002, longitude: 120.134, location: '青岛理工大学(黄岛校区)' },
          'DM-02': { latitude: 35.973, longitude: 120.161, location: '香江路商圈' },
          'DM-03': { latitude: 35.951, longitude: 120.170, location: '长江购物广场' },
          'DM-04': { latitude: 35.952, longitude: 120.181, location: '万达广场(黄岛店)' },
          'DM-05': { latitude: 35.942, longitude: 120.163, location: '中国石油大学(华东)' },
          'DM-06': { latitude: 35.955, longitude: 120.163, location: '千禧银杏苑' },
          'DM-07': { latitude: 35.964, longitude: 120.148, location: '长城文化公园' },
          'DM-08': { latitude: 35.957, longitude: 120.166, location: '悦湖兰庭' },
          'DM-09': { latitude: 35.946, longitude: 120.197, location: '唐岛湾公园' },
          'DM-10': { latitude: 35.944, longitude: 120.153, location: '西海岸新区人民医院' },
          'DM-11': { latitude: 35.957, longitude: 120.118, location: '山东科技大学(青岛校区)' },
          'DM-12': { latitude: 35.962, longitude: 120.240, location: '薛家岛充电中心' },
        }
        for (const [id, entry] of Object.entries(dmCoordMap)) {
          mockCoordMap[id] = entry
        }
        vehicleList.value = list.map((v: any) => {
          // Always prefer mock coordinates (database may have stale/incorrect coords)
          const mock = mockCoordMap[v.id]
          return {
            id: v.id,
            name: v.name || v.id,
            model: v.model || 'DM-A1',
            status: mapBackendStatus(v.status),
            battery: v.battery ? Math.round(Number(v.battery)) : 0,
            mileage: v.mileage ? Math.round(Number(v.mileage)) : 0,
            location: v.location || mock?.location || '',
            latitude: mock?.latitude || (v.latitude ? Number(v.latitude) : undefined),
            longitude: mock?.longitude || (v.longitude ? Number(v.longitude) : undefined),
            lastUpdate: v.lastUpdate || v.updatedAt || new Date().toISOString().slice(0, 16).replace('T', ' '),
            driver: '自动'
          }
        })
        isOfflineMode.value = false
      }
    } catch (e: any) {
      isOfflineMode.value = true
      ElMessage.error('加载车辆列表失败')
    } finally {
      isLoading.value = false
    }
  }

  function mapBackendStatus(status: string): Vehicle['status'] {
    const map: Record<string, Vehicle['status']> = {
      standby: 'standby',
      delivering: 'delivery',
      delivery: 'delivery',
      charging: 'charging',
      fault: 'fault',
      idle: 'standby',
      busy: 'delivery'
    }
    return map[status] || 'standby'
  }

  function mapFrontendStatus(status: Vehicle['status']): string {
    const map: Record<string, string> = {
      standby: 'standby',
      delivery: 'delivering',
      charging: 'charging',
      fault: 'fault'
    }
    return map[status] || status
  }

  const updateVehicleStatus = async (id: string, status: Vehicle['status']) => {
    const vehicle = vehicleList.value.find(v => v.id === id)
    const prevStatus = vehicle?.status
    if (vehicle) {
      vehicle.status = status
      vehicle.lastUpdate = new Date().toISOString().slice(0, 16).replace('T', ' ')
    }
    try {
      await api.updateVehicleStatus(id, mapFrontendStatus(status))
    } catch (e: any) {
      if (vehicle && prevStatus) vehicle.status = prevStatus
      ElMessage.error('更新车辆状态失败')
      throw e
    }
  }

  async function addVehicle(data: any) {
    const id = data.id || `V${String(Date.now()).slice(-6)}`
    const payload: any = {
      id,
      name: data.name,
      model: data.model || 'DM-A1',
      type: data.type || 'delivery',
      status: data.status || 'standby',
      battery: data.battery ?? 100,
      mileage: data.mileage ?? 0,
      location: data.location || ''
    }
    // latitude/longitude 只在有值时发送，避免 null BigDecimal 问题
    if (data.latitude != null) payload.latitude = data.latitude
    if (data.longitude != null) payload.longitude = data.longitude
    const res = await api.createVehicle(payload)
    await fetchVehicles()
    return res.data
  }

  async function updateVehicle(id: string, data: any) {
    const res = await api.updateVehicle(id, { id, ...data })
    await fetchVehicles()
    return res.data
  }

  async function removeVehicle(id: string) {
    const res = await api.deleteVehicle(id)
    await fetchVehicles()
    return res.data
  }

  function handleWsVehicleUpdate(data: any) {
    if (!data || !data.vehicleId) return
    const v = vehicleList.value.find(x => x.id === data.vehicleId)
    if (v) {
      const prevBattery = v.battery
      const newStatus = mapBackendStatus(data.status)
      if (v.status !== newStatus) {
        v.status = newStatus
        v.lastUpdate = new Date().toISOString().slice(0, 16).replace('T', ' ')
      }
      // AI 异常检测
      try {
        const aiAlertStore = useAIAlertStore()
        aiAlertStore.checkBatteryAnomaly(v, prevBattery)
      } catch { /* store not initialized yet */ }
    } else {
      fetchVehicles()
    }
  }

  function handleWsVehiclePosition(data: any) {
    if (!data || !data.vehicleId) return
    vehiclePositions.value.set(data.vehicleId, {
      lat: Number(data.latitude ?? data.lat),
      lng: Number(data.longitude ?? data.lng),
      taskId: data.taskId,
      progress: data.progress
    })
    // Also update vehicle list coordinates
    const v = vehicleList.value.find(x => x.id === data.vehicleId)
    if (v) {
      v.latitude = Number(data.latitude ?? data.lat)
      v.longitude = Number(data.longitude ?? data.lng)
    }
  }

  function handleWsReconnected() {
    fetchVehicles()
  }

  function initWebSocket() {
    connectWebSocket(
      () => { wsConnected.value = true },
      () => { wsConnected.value = false }
    )
    wsOn('vehicle-update', handleWsVehicleUpdate)
    wsOn('vehicle-position', handleWsVehiclePosition)
    window.addEventListener('ws-reconnected', handleWsReconnected)
  }

  function cleanupWebSocket() {
    wsOff('vehicle-update', handleWsVehicleUpdate)
    wsOff('vehicle-position', handleWsVehiclePosition)
    window.removeEventListener('ws-reconnected', handleWsReconnected)
    disconnectWebSocket()
    wsConnected.value = false
  }

  return {
    vehicleList,
    filterStatus,
    searchQuery,
    filteredVehicles,
    statusCounts,
    isLoading,
    wsConnected,
    isOfflineMode,
    vehiclePositions,
    getVehicleById,
    updateVehicleStatus,
    fetchVehicles,
    addVehicle,
    updateVehicle,
    removeVehicle,
    initWebSocket,
    cleanupWebSocket
  }
})
