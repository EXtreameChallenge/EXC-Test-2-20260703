import type { Ref, ComputedRef } from 'vue'
import { unref } from 'vue'
import { hourlyOrders, regionDistribution, alerts, simClock, resetSimulationData, type SimAlert } from './mockData'
import { getLocationsByType } from '../data/locations'
import type { Vehicle, Task } from '../data/mock'
import { taskTemplates, orderTemplates, chargingStations, deliveryLocations, vehicles as mockVehicles, tasks as mockTasks } from '../data/mock'

interface SimulationStores {
  vehicleList: Ref<Vehicle[]>
  taskList: Ref<Task[]>
  isOfflineMode: Ref<boolean>
  statusCounts: ComputedRef<{ standby: number; delivery: number; charging: number; fault: number }>
  vehiclePositions: Ref<Map<string, { lat: number; lng: number; taskId?: string; progress?: number }>>
  tickOrders: (vehicleList: Vehicle[]) => void
  addMockOrder: (template: any) => void
  resetOrders: () => void
  addMockTask: (template: any) => void
  resetTasks: () => void
}

// 模拟路线（青岛区域）
const SIM_ROUTES: Record<string, Array<{ lat: number; lng: number }>> = {
  default: [
    { lat: 35.955, lng: 120.120 }, { lat: 35.958, lng: 120.135 },
    { lat: 35.962, lng: 120.150 }, { lat: 35.968, lng: 120.165 },
    { lat: 35.973, lng: 120.180 }, { lat: 35.978, lng: 120.195 },
    { lat: 35.982, lng: 120.210 }, { lat: 35.985, lng: 120.225 },
  ],
  short: [
    { lat: 35.946, lng: 120.197 }, { lat: 35.950, lng: 120.190 },
    { lat: 35.954, lng: 120.183 }, { lat: 35.958, lng: 120.176 },
    { lat: 35.962, lng: 120.170 },
  ]
}

const vehicleRouteProgress = new Map<string, { routeKey: string; pointIndex: number; fraction: number }>()

let timers: ReturnType<typeof setTimeout>[] = []
let running = false
let alertIdCounter = 100

// ========== 常量 ==========
const CYCLE_DURATION = 10 * 60 * 1000  // 10分钟
const VIRTUAL_DAY_START = 8
const VIRTUAL_DAY_END = 20

function rand(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

function now(): string {
  return new Date().toISOString().slice(0, 16).replace('T', ' ')
}

// ========== 虚拟时钟 ==========
function updateVirtualClock() {
  const elapsed = Date.now() - simClock.value.cycleStart
  const progress = Math.min(elapsed / CYCLE_DURATION, 1)
  simClock.value.virtualHour = VIRTUAL_DAY_START + progress * (VIRTUAL_DAY_END - VIRTUAL_DAY_START)

  // 更新图表数据反映虚拟时间
  const hourIndex = Math.min(Math.floor(progress * 12), 11)
  if (hourlyOrders.value[hourIndex]) {
    hourlyOrders.value[hourIndex].count = Math.max(0,
      hourlyOrders.value[hourIndex].count + rand(-3, 5))
  }
}

function getVirtualHour(): number {
  return simClock.value.virtualHour
}

function getTaskCreateProbability(): number {
  const h = getVirtualHour()
  if (h < 10) return 0.4
  if (h < 14) return 0.2
  if (h < 17) return 0.3
  return 0
}

function getOrderBatchSize(): number {
  const h = getVirtualHour()
  if (h < 10) return rand(1, 3)
  if (h < 14) return rand(0, 2)
  if (h < 17) return rand(1, 2)
  return rand(0, 1)
}

function scheduleNext(fn: () => void, minMs: number, maxMs: number) {
  if (!running) return
  const interval = rand(minMs, maxMs)
  const timer = setInterval(() => {
    if (!running) { clearInterval(timer); return }
    fn()
  }, interval)
  timers.push(timer as unknown as ReturnType<typeof setTimeout>)
}

// ========== VEHICLE SIMULATION ==========
function tickVehicles(stores: SimulationStores) {
  if (!unref(stores.isOfflineMode)) return
  const vehicles = unref(stores.vehicleList)

  for (const v of vehicles) {
    switch (v.status) {
      case 'charging':
        v.battery = Math.min(100, v.battery + rand(2, 5))
        if (v.battery >= 95) {
          v.status = 'standby'
          v.location = getLocationsByType('depot')[rand(0, 2)].name
          v.lastUpdate = now()
          vehicleRouteProgress.delete(v.id)
          pushAlert('info', `${v.name}充电完成，已恢复待命`, v.id, v.name)
        }
        break

      case 'delivery':
        v.battery = Math.max(0, v.battery - rand(1, 3))
        v.mileage += rand(5, 20)
        v.lastUpdate = now()
        moveVehicleAlongRoute(v, stores)

        if (v.battery <= 15) {
          v.status = 'charging'
          const station = chargingStations[rand(0, chargingStations.length - 1)]
          v.location = station.name
          v.latitude = station.lat
          v.longitude = station.lng
          v.lastUpdate = now()
          vehicleRouteProgress.delete(v.id)
          pushAlert('warning', `${v.name}电量低于15%，已自动前往充电`, v.id, v.name)
        } else if (Math.random() < 0.15) {
          v.status = 'standby'
          v.location = getLocationsByType('depot')[rand(0, 2)].name
          v.lastUpdate = now()
          vehicleRouteProgress.delete(v.id)
        }
        break

      case 'standby':
        if (Math.random() < 0.08) {
          v.status = 'delivery'
          const loc = deliveryLocations[rand(0, deliveryLocations.length - 1)]
          v.location = loc.name
          v.lastUpdate = now()
        }
        break

      case 'fault':
        if (Math.random() < 0.025) {
          v.status = 'standby'
          v.location = getLocationsByType('depot')[rand(0, 2)].name
          v.lastUpdate = now()
          vehicleRouteProgress.delete(v.id)
          pushAlert('info', `${v.name}故障已自动恢复`, v.id, v.name)
        }
        break
    }
  }
}

function moveVehicleAlongRoute(v: Vehicle, stores: SimulationStores) {
  let progress = vehicleRouteProgress.get(v.id)
  if (!progress) {
    const routeKeys = Object.keys(SIM_ROUTES)
    const routeKey = routeKeys[rand(0, routeKeys.length - 1)]
    progress = { routeKey, pointIndex: 0, fraction: 0 }
    vehicleRouteProgress.set(v.id, progress)
  }
  const route = SIM_ROUTES[progress.routeKey]
  if (!route || route.length < 2) return

  progress.fraction += 0.15 + Math.random() * 0.1
  if (progress.fraction >= 1) { progress.fraction = 0; progress.pointIndex++ }
  if (progress.pointIndex >= route.length - 1) { progress.pointIndex = 0; progress.fraction = 0 }

  const from = route[progress.pointIndex]
  const to = route[Math.min(progress.pointIndex + 1, route.length - 1)]
  v.latitude = from.lat + (to.lat - from.lat) * progress.fraction
  v.longitude = from.lng + (to.lng - from.lng) * progress.fraction

  const executingTask = unref(stores.taskList).find(t => t.vehicleId === v.id && t.status === 'executing')
  unref(stores.vehiclePositions).set(v.id, {
    lat: v.latitude, lng: v.longitude,
    taskId: executingTask?.id,
    progress: executingTask?.progress || 0
  })
}

// ========== TASK SIMULATION ==========
function tickTasks(stores: SimulationStores) {
  if (!unref(stores.isOfflineMode)) return
  const tasks = unref(stores.taskList)
  const vehicles = unref(stores.vehicleList)

  for (const t of tasks) {
    switch (t.status) {
      case 'pending':
        if (Math.random() < 0.2) t.status = 'confirmed'
        break
      case 'confirmed':
        if (Math.random() < 0.25) {
          const standby = vehicles.find(v => v.status === 'standby' && v.battery > 30)
          if (standby) {
            t.status = 'executing'
            t.vehicleId = standby.id
            t.vehicleName = standby.name
            t.progress = 0
            standby.status = 'delivery'
            standby.lastUpdate = now()
          }
        }
        break
      case 'executing':
        t.progress = Math.min(100, (t.progress || 0) + rand(5, 15))
        if (t.progress >= 100) {
          t.status = 'completed'
          t.progress = 100
          if (t.vehicleId) {
            const vehicle = vehicles.find(v => v.id === t.vehicleId)
            if (vehicle) {
              vehicle.status = 'standby'
              vehicle.location = getLocationsByType('depot')[rand(0, 2)].name
              vehicle.lastUpdate = now()
            }
          }
          pushAlert('info', `任务${t.name}已完成`, t.vehicleId, t.vehicleName)
        }
        break
    }
  }

  // 自动补充新任务
  const activeCount = tasks.filter(t =>
    t.status === 'pending' || t.status === 'confirmed' || t.status === 'executing'
  ).length
  if (activeCount < 3 && Math.random() < getTaskCreateProbability()) {
    stores.addMockTask(taskTemplates[rand(0, taskTemplates.length - 1)])
  }
}

// ========== ORDER SIMULATION ==========
function tickOrders(stores: SimulationStores) {
  if (!unref(stores.isOfflineMode)) return
  const vehicles = unref(stores.vehicleList)
  stores.tickOrders(vehicles)

  const batchSize = getOrderBatchSize()
  for (let i = 0; i < batchSize; i++) {
    stores.addMockOrder(orderTemplates[rand(0, orderTemplates.length - 1)])
  }
}

// ========== CHART DATA ==========
function tickChartData() {
  const data = hourlyOrders.value
  if (data.length > 0) {
    const last = data[data.length - 1]
    last.count = Math.max(0, last.count + rand(-5, 8))
  }
  regionDistribution.value.forEach(r => {
    r.count = Math.max(1, r.count + rand(-3, 3))
  })
}

// ========== ALERTS ==========
function pushAlert(level: SimAlert['level'], message: string, vehicleId?: string, vehicleName?: string) {
  const alert: SimAlert = {
    id: `A${String(++alertIdCounter).padStart(3, '0')}`,
    level, message, vehicleId, vehicleName,
    time: now(), status: 'unconfirmed',
  }
  alerts.value.unshift(alert)
  if (alerts.value.length > 10) alerts.value = alerts.value.slice(0, 10)
}

function tickAlerts(stores: SimulationStores) {
  if (!unref(stores.isOfflineMode)) return
  const vehicles = unref(stores.vehicleList)
  const roll = Math.random()
  if (roll < 0.3) {
    const lowBattery = vehicles.filter(v => v.battery > 15 && v.battery <= 30)
    if (lowBattery.length > 0) {
      const v = lowBattery[rand(0, lowBattery.length - 1)]
      pushAlert('warning', `${v.name}电量偏低(${v.battery}%)，建议充电`, v.id, v.name)
    }
  } else if (roll < 0.5) {
    const v = vehicles[rand(0, vehicles.length - 1)]
    pushAlert('info', `${v.name}已到达${v.location}`, v.id, v.name)
  }
}

// ========== 10分钟周期重置 ==========
function checkCycleReset(stores: SimulationStores) {
  const elapsed = Date.now() - simClock.value.cycleStart
  if (elapsed >= CYCLE_DURATION && !simClock.value.isResetting) {
    simClock.value.isResetting = true

    setTimeout(() => {
      // 恢复车辆初始状态
      const vehicles = unref(stores.vehicleList)
      for (let i = 0; i < vehicles.length && i < mockVehicles.length; i++) {
        Object.assign(vehicles[i], {
          battery: mockVehicles[i].battery,
          mileage: mockVehicles[i].mileage,
          status: mockVehicles[i].status,
          location: mockVehicles[i].location,
          latitude: mockVehicles[i].latitude,
          longitude: mockVehicles[i].longitude,
          lastUpdate: now(),
        })
      }

      stores.resetTasks()
      stores.resetOrders()
      resetSimulationData()
      vehicleRouteProgress.clear()

      simClock.value.cycleCount++
      simClock.value.cycleStart = Date.now()
      simClock.value.isResetting = false
      alertIdCounter = 100

      pushAlert('info', `模拟周期 #${simClock.value.cycleCount + 1} 已开始`)
    }, 3000)
  }
}

// ========== LIFECYCLE ==========
export function startSimulation(stores: SimulationStores) {
  if (running) return
  if (!unref(stores.isOfflineMode)) return
  running = true
  simClock.value.cycleStart = Date.now()

  scheduleNext(() => tickVehicles(stores), 3000, 5000)
  scheduleNext(() => tickTasks(stores), 5000, 8000)
  scheduleNext(() => tickOrders(stores), 10000, 15000)
  scheduleNext(tickChartData, 10000, 10000)
  scheduleNext(() => tickAlerts(stores), 15000, 30000)
  scheduleNext(updateVirtualClock, 5000, 5000)
  scheduleNext(() => checkCycleReset(stores), 10000, 10000)
}

export function stopSimulation() {
  running = false
  timers.forEach(t => clearInterval(t))
  timers = []
}

export function isSimulationRunning(): boolean {
  return running
}

export function getVirtualTime(): string {
  const h = Math.floor(getVirtualHour())
  const m = Math.floor((getVirtualHour() - h) * 60)
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}
