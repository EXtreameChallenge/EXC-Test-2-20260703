<template>
  <div class="vehicle-map-page">
    <PageHeader :title="t('nav.map')" subtitle="实时查看所有车辆位置与状态">
      <template #actions>
        <el-button @click="refreshVehicles" :loading="loading">
          <el-icon class="mr-1"><Refresh /></el-icon>刷新
        </el-button>
      </template>
    </PageHeader>

    <div class="map-wrapper">
      <div ref="mapContainer" class="map-container"></div>

      <!-- AI 路线优化建议 -->
      <div class="map-ai-panel">
        <div class="ai-panel-header">
          <span class="ai-pulse-dot"></span>
          <span>AI 路线优化</span>
          <div class="ai-panel-actions">
            <span v-if="aiRouteTimestamp" class="ai-panel-time">{{ aiRouteTimestamp }}</span>
            <button class="ai-refresh-btn" @click="refreshAIRoute" :disabled="aiRouteLoading">
              {{ aiRouteLoading ? '...' : '↻' }}
            </button>
          </div>
        </div>
        <div class="ai-panel-body">
          <!-- 真实AI结果 -->
          <div v-if="aiRouteHasData" v-for="(s, i) in mapAI" :key="i" class="ai-route-item">
            <span class="route-vehicle">{{ s.vehicle }}</span>
            <span class="route-suggestion">{{ s.suggestion }}</span>
          </div>
          <!-- 加载中 -->
          <div v-else-if="aiRouteLoading" class="ai-route-loading">分析中...</div>
          <!-- 无缓存 -->
          <div v-else class="ai-route-empty" @click="refreshAIRoute">
            点击获取AI路线建议
          </div>
        </div>
      </div>

      <!-- 图例 -->
      <div class="map-legend">
        <div class="legend-item" v-for="item in legendItems" :key="item.label">
          <span class="legend-dot" :style="{ background: item.color }"></span>
          <span class="legend-label">{{ item.label }}</span>
          <span class="legend-count">{{ item.count }}</span>
        </div>
        <div class="legend-divider"></div>
        <div class="legend-item legend-toggle">
          <el-switch v-model="showGeofences" @change="toggleGeofenceVisibility" size="small" />
          <span class="legend-label">地理围栏</span>
        </div>
      </div>

      <!-- 车辆详情面板 -->
      <Transition name="slide-panel">
        <div v-if="selectedVehicle" class="vehicle-detail-panel">
          <div class="panel-header">
            <h3>{{ selectedVehicle.name }}</h3>
            <button class="panel-close" @click="selectedVehicle = null">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
            </button>
          </div>
          <div class="panel-body">
            <div class="panel-row">
              <span class="panel-label">编号</span>
              <span class="panel-value">{{ selectedVehicle.id }}</span>
            </div>
            <div class="panel-row">
              <span class="panel-label">型号</span>
              <span class="panel-value">{{ selectedVehicle.model }}</span>
            </div>
            <div class="panel-row">
              <span class="panel-label">状态</span>
              <el-tag :type="getStatusTagType(selectedVehicle.status)" size="small">{{ getStatusLabel(selectedVehicle.status) }}</el-tag>
            </div>
            <div class="panel-row">
              <span class="panel-label">电量</span>
              <div class="panel-battery">
                <div class="battery-bar-wrapper">
                  <div class="battery-bar-fill" :class="getBatteryClass(selectedVehicle.battery)" :style="{ width: selectedVehicle.battery + '%' }"></div>
                </div>
                <span>{{ selectedVehicle.battery }}%</span>
              </div>
            </div>
            <div class="panel-row">
              <span class="panel-label">位置</span>
              <span class="panel-value">{{ selectedVehicle.location }}</span>
            </div>
            <div class="panel-row">
              <span class="panel-label">里程</span>
              <span class="panel-value">{{ selectedVehicle.mileage?.toLocaleString() || '-' }} km</span>
            </div>
          </div>
          <div class="panel-footer">
            <el-button type="primary" size="small" @click="$router.push(`/admin/fleet/vehicles/${selectedVehicle.id}`)">查看详情</el-button>
          </div>
        </div>
      </Transition>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed, nextTick, watch } from 'vue'
import { Refresh } from '@element-plus/icons-vue'
import 'leaflet/dist/leaflet.css'
import PageHeader from '../../components/layout/PageHeader.vue'
import { useVehicleStore } from '../../stores/vehicle'
import { useTaskStore } from '../../stores/task'
import { getVehicleRealtime, getGeofences } from '../../api'
import { generateRouteOptimization } from '../../api/glm'
import { useAIResult } from '../../composables/useAIResult'
import { on as wsOn, off as wsOff } from '../../utils/websocket'
import { useMapRoute } from '../../composables/useMapRoute'
import { t, locale } from '../../i18n'

const vehicleStore = useVehicleStore()
const taskStore = useTaskStore()
const aiResult = useAIResult('mapRoute')

const mapContainer = ref(null)
const loading = ref(false)
const selectedVehicle = ref(null)
let map = null
const markerMap = new Map() // vehicleId -> { marker, vehicle }
let geofenceLayers = []
const showGeofences = ref(true)
let mapRoute = null

// ===== AI 路线优化建议（真实AI + localStorage缓存） =====
const mapAI = ref([])
const aiRouteLoading = ref(false)
const aiRouteHasData = ref(false)
const aiRouteTimestamp = ref(formatCacheTime(aiResult.getCachedTimestamp()))

// 初始化时加载缓存
const cachedRaw = aiResult.getCachedResult()
if (cachedRaw) {
  try {
    const parsed = JSON.parse(cachedRaw)
    if (Array.isArray(parsed) && parsed.length > 0) {
      mapAI.value = parsed
      aiRouteHasData.value = true
    }
  } catch {}
}

function formatCacheTime(ts) {
  if (!ts) return ''
  const d = new Date(ts)
  const now = new Date()
  const isToday = d.toDateString() === now.toDateString()
  const timeStr = d.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })
  return isToday ? `今天 ${timeStr}` : `${d.getMonth() + 1}/${d.getDate()} ${timeStr}`
}

async function refreshAIRoute() {
  aiRouteLoading.value = true
  try {
    const vehicles = vehicleStore.vehicleList || []
    const tasks = taskStore.taskList || []
    const result = await generateRouteOptimization(vehicles, tasks)
    if (result && result.length > 0) {
      mapAI.value = result
      aiRouteHasData.value = true
      aiResult.setCachedResult(JSON.stringify(result))
      aiRouteTimestamp.value = formatCacheTime(Date.now())
    }
  } catch (e) {
    console.error('[VehicleMap] AI 路线优化失败:', e)
  } finally {
    aiRouteLoading.value = false
  }
}

// Mock coordinates — synced with mock.ts
const MOCK_COORDS = {
  V001: [35.946, 120.197], V002: [35.973, 120.161], V003: [35.962, 120.240],
  V004: [36.002, 120.134], V005: [35.952, 120.181], V006: [35.951, 120.170],
  V007: [35.964, 120.148], V008: [35.955, 120.163], V009: [35.942, 120.163],
  V010: [35.957, 120.166], V011: [35.957, 120.118], V012: [35.944, 120.153],
}

// Route paths for each vehicle — nearby waypoints for realistic movement
const VEHICLE_ROUTES = {
  V001: [[35.946, 120.197], [35.947, 120.195], [35.948, 120.193], [35.947, 120.195]],
  V002: [[35.973, 120.161], [35.972, 120.163], [35.971, 120.165], [35.972, 120.163]],
  V003: [[35.962, 120.240], [35.963, 120.238], [35.964, 120.236], [35.963, 120.238]],
  V004: [[36.002, 120.134], [36.001, 120.136], [36.000, 120.138], [36.001, 120.136]],
  V005: [[35.952, 120.181], [35.953, 120.183], [35.954, 120.185], [35.953, 120.183]],
  V006: [[35.951, 120.170], [35.952, 120.172], [35.953, 120.174], [35.952, 120.172]],
  V007: [[35.964, 120.148], [35.963, 120.150], [35.962, 120.152], [35.963, 120.150]],
  V008: [[35.955, 120.163], [35.956, 120.165], [35.957, 120.167], [35.956, 120.165]],
  V009: [[35.942, 120.163], [35.943, 120.165], [35.944, 120.167], [35.943, 120.165]],
  V010: [[35.957, 120.166], [35.958, 120.168], [35.959, 120.170], [35.958, 120.168]],
  V011: [[35.957, 120.118], [35.958, 120.120], [35.959, 120.122], [35.958, 120.120]],
  V012: [[35.944, 120.153], [35.945, 120.155], [35.946, 120.157], [35.945, 120.155]],
}

// Mutable positions for animation
const livePositions = {}
// Animation state: { pathIndex, progress(0-1) }
const animState = {}
let movementTimer = null

function isLightTheme() {
  return document.documentElement.classList.contains('orbit-theme-light')
}

const statusColors = computed(() => {
  if (isLightTheme()) {
    return { standby: '#0d9488', delivery: '#2563eb', delivering: '#2563eb', charging: '#d97706', fault: '#dc2626' }
  }
  return { standby: '#00e5b0', delivery: '#00d4ff', delivering: '#00d4ff', charging: '#ffab40', fault: '#ff6b6b' }
})

const legendItems = computed(() => {
  const counts = { standby: 0, delivery: 0, charging: 0, fault: 0 }
  vehicleStore.vehicleList.forEach(v => {
    if (v.status === 'delivering') counts.delivery++
    else if (counts[v.status] !== undefined) counts[v.status]++
  })
  return [
    { label: '待命', color: statusColors.value.standby, count: counts.standby },
    { label: '配送中', color: statusColors.value.delivery, count: counts.delivery },
    { label: '充电中', color: statusColors.value.charging, count: counts.charging },
    { label: '故障', color: statusColors.value.fault, count: counts.fault },
  ]
})

function getStatusTagType(status) {
  const map = { standby: 'success', delivery: '', delivering: '', charging: 'warning', fault: 'danger' }
  return map[status] || 'info'
}

function getStatusLabel(status) {
  const map = { standby: '待命', delivery: '配送中', delivering: '配送中', charging: '充电中', fault: '故障' }
  return map[status] || status
}

function getBatteryClass(b) {
  if (b > 60) return 'bar-green'
  if (b > 30) return 'bar-orange'
  return 'bar-red'
}

async function initMap() {
  const L = await import('leaflet')
  // Expose L globally for useMapRoute
  window.L = L

  // 默认中心点（青岛西海岸新区）
  const defaultCenter = [35.952, 120.165]
  const defaultZoom = 14

  map = L.map(mapContainer.value, {
    center: defaultCenter,
    zoom: defaultZoom,
    zoomControl: false,
  })

  // 暗色地图瓦片 - 使用高德地图（国内稳定）
  L.tileLayer('https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}', {
    attribution: '&copy; 高德地图',
    subdomains: '1234',
    maxZoom: 18,
  }).addTo(map)

  // 缩放控件放到右下角
  L.control.zoom({ position: 'bottomright' }).addTo(map)

  // Force map to recalculate size (fixes rendering issues)
  setTimeout(() => map.invalidateSize(), 100)

  // Initialize route composable
  const mapRef = { value: map }
  mapRoute = useMapRoute(mapRef)

  // Initialize live positions and animation state from mock data
  Object.keys(MOCK_COORDS).forEach(id => {
    livePositions[id] = [...MOCK_COORDS[id]]
    animState[id] = { pathIndex: 0, progress: 0 }
  })

  updateMarkers(L)
  drawVehicleRoutes(L)
  loadGeofences(L)
  await loadActiveRoutes()
  startVehicleAnimation()
}

function getVehicleCoords(v) {
  // Check realtime position from WebSocket first (Pinia auto-unwraps refs)
  const pos = vehicleStore.vehiclePositions?.get?.(v.id)
  if (pos && pos.lat && pos.lng) return [pos.lat, pos.lng]
  // Fall back to live animated positions
  if (livePositions[v.id]) return livePositions[v.id]
  // Also try V-XXX format (backend uses V-001, mock uses V001)
  const altId = v.id?.startsWith('V-') ? 'V' + v.id.slice(2) : 'V-' + v.id?.slice(1)
  if (altId && livePositions[altId]) return livePositions[altId]
  const lat = Number(v.latitude)
  const lng = Number(v.longitude)
  if (Number.isFinite(lat) && Number.isFinite(lng) && lat !== 0 && lng !== 0) return [lat, lng]
  return null
}

async function loadActiveRoutes() {
  if (!mapRoute) return
  const executingTasks = taskStore.taskList.filter(t => t.status === 'executing')
  for (const task of executingTasks) {
    if (!task.vehicleId) continue
    const route = await mapRoute.loadRoute(task.id)
    if (route) {
      const color = getVehicleColorById(task.vehicleId)
      mapRoute.drawRoute(route, color)
      // Position vehicle at current location
      if (route.currentLat && route.currentLng) {
        mapRoute.updateVehicleMarker({
          vehicleId: task.vehicleId,
          lat: route.currentLat,
          lng: route.currentLng,
          taskId: task.id,
          progress: route.progressPct
        }, color)
      }
    }
  }
}

function getVehicleColorById(vehicleId) {
  const v = vehicleStore.vehicleList.find(x => x.id === vehicleId)
  if (!v) return '#00d4ff'
  return statusColors.value[v.status] || (isLightTheme() ? '#94a3b8' : 'rgba(255,255,255,0.4)')
}

function handleVehiclePosition(data) {
  if (!mapRoute || !data.vehicleId) return
  const lat = Number(data.lat)
  const lng = Number(data.lng)
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return
  const color = getVehicleColorById(data.vehicleId)
  mapRoute.updateVehicleMarker({
    vehicleId: data.vehicleId,
    lat,
    lng,
    taskId: data.taskId,
    progress: data.progress
  }, color)
}

function updateMarkers(L) {
  if (!L || !map) return

  const vehicleList = vehicleStore.vehicleList
  const seenIds = new Set()

  vehicleList.forEach(v => {
    const coords = getVehicleCoords(v)
    if (!coords) return
    const [lat, lng] = coords
    const color = statusColors.value[v.status] || (isLightTheme() ? '#94a3b8' : 'rgba(255,255,255,0.4)')
    seenIds.add(v.id)

    const existing = markerMap.get(v.id)
    if (existing) {
      // Just update position and color — no DOM rebuild
      existing.marker.setLatLng([lat, lng])
      const dot = existing.marker.getElement()?.querySelector('.marker-dot')
      if (dot) {
        dot.style.background = color
        dot.style.boxShadow = `0 0 16px ${color}aa, 0 0 4px ${color}`
      }
    } else {
      const icon = L.divIcon({
        className: 'vehicle-marker',
        html: `<div class="marker-dot" style="background:${color};box-shadow:0 0 16px ${color}aa, 0 0 4px ${color}">
          <span class="marker-label">${v.name?.replace('无人车-', 'V') || v.id}</span>
        </div>`,
        iconSize: [40, 28],
        iconAnchor: [20, 14],
      })

      const marker = L.marker([lat, lng], { icon })
        .addTo(map)
        .on('click', () => {
          selectedVehicle.value = v
        })

      markerMap.set(v.id, { marker, vehicle: v })
    }
  })

  // Remove markers for vehicles no longer in list
  for (const [id, entry] of markerMap) {
    if (!seenIds.has(id)) {
      entry.marker.remove()
      markerMap.delete(id)
    }
  }
}

// Default geofences for demo when backend has none
const defaultGeofences = [
  { name: '山东科技大学校区围栏', lat: 35.957, lng: 120.118, radius: 600, type: 'circle', enabled: true },
  { name: '万达广场配送区', lat: 35.952, lng: 120.181, radius: 400, type: 'circle', enabled: true },
  { name: '唐岛湾公园禁行区', lat: 35.946, lng: 120.197, radius: 300, type: 'circle', enabled: true },
  { name: '长江购物广场配送范围', lat: 35.951, lng: 120.170, radius: 500, type: 'circle', enabled: true },
  { name: '长城文化公园安全区', lat: 35.964, lng: 120.148, radius: 400, type: 'circle', enabled: true },
]

async function loadGeofences(L) {
  // 清除旧围栏图层
  geofenceLayers.forEach(l => l.remove())
  geofenceLayers = []

  try {
    const res = await getGeofences()
    const data = res.data?.data || res.data || []
    const geofences = (Array.isArray(data) && data.length > 0) ? data : defaultGeofences

    geofences.forEach(g => {
      // Map backend status (0/1) to enabled boolean
      const isEnabled = g.enabled !== undefined ? g.enabled : g.status === 1
      if (!isEnabled) return

      // Parse boundary JSON to get lat/lng/radius
      let lat = g.lat || g.latitude || g.center?.lat
      let lng = g.lng || g.longitude || g.center?.lng
      let radius = g.radius

      if (!lat && g.boundary) {
        try {
          const b = typeof g.boundary === 'string' ? JSON.parse(g.boundary) : g.boundary
          if (b) { lat = b.lat ?? null; lng = b.lng ?? null; radius = b.radius ?? null }
        } catch {}
      }

      if (!lat || !lng) return
      lat = Number(lat)
      lng = Number(lng)
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return

      const isLight = isLightTheme()

      let layer
      if (g.type === 'circle' && g.radius) {
        layer = L.circle([lat, lng], {
          radius: g.radius,
          color: isLight ? '#1d4ed8' : '#00d4ff',
          fillColor: isLight ? '#3b82f6' : '#00d4ff',
          fillOpacity: 0.25,
          weight: 3,
          dashArray: '10 6',
          opacity: 1,
        })
      } else if (g.type === 'polygon' && g.polygon) {
        layer = L.polygon(g.polygon, {
          color: isLight ? '#1d4ed8' : '#00d4ff',
          fillColor: isLight ? '#3b82f6' : '#00d4ff',
          fillOpacity: 0.25,
          weight: 3,
          dashArray: '10 6',
          opacity: 1,
        })
      }

      if (layer) {
        layer.bindTooltip(g.name || '围栏区域', { permanent: false, direction: 'top' })
        layer.addTo(map)
        geofenceLayers.push(layer)
      }
    })
  } catch (e) {
    console.error('[VehicleMap] 加载围栏失败:', e)
  }
}

function toggleGeofenceVisibility() {
  if (showGeofences.value) {
    geofenceLayers.forEach(l => l.addTo(map))
  } else {
    geofenceLayers.forEach(l => l.remove())
  }
}

async function fetchRealtimePositions() {
  // Don't override mock coordinates from realtime API
}

// Draw route polylines for all vehicles (hidden by default, no visual lines)
function drawVehicleRoutes(L) {
  // No visible route lines — vehicles just move along paths
}

// Lerp between two coordinates
function lerp(a, b, t) {
  return a + (b - a) * t
}

// Vehicle movement simulation — follow routes
function startVehicleAnimation() {
  if (movementTimer) return

  movementTimer = setInterval(() => {
    if (!map) return

    Object.keys(VEHICLE_ROUTES).forEach(id => {
      const route = VEHICLE_ROUTES[id]
      const state = animState[id]
      const pos = livePositions[id]
      if (!route || !state || !pos) return

      const { pathIndex } = state
      const from = route[pathIndex]
      const to = route[(pathIndex + 1) % route.length]
      if (!from || !to) return

      // Advance progress
      state.progress += 0.12

      if (state.progress >= 1) {
        state.progress = 0
        state.pathIndex = (pathIndex + 1) % (route.length - 1)
        const nextFrom = route[state.pathIndex]
        pos[0] = nextFrom[0]
        pos[1] = nextFrom[1]
      } else {
        pos[0] = lerp(from[0], to[0], state.progress)
        pos[1] = lerp(from[1], to[1], state.progress)
      }

      // Update marker position
      const entry = markerMap.get(id)
      if (entry) {
        entry.marker.setLatLng([pos[0], pos[1]])
      }
    })
  }, 800)
}

function stopVehicleAnimation() {
  if (movementTimer) {
    clearInterval(movementTimer)
    movementTimer = null
  }
}

async function refreshVehicles() {
  loading.value = true
  await vehicleStore.fetchVehicles()
  await fetchRealtimePositions()
  const L = await import('leaflet')
  updateMarkers(L)
  drawVehicleRoutes(L)
  await loadActiveRoutes()
  loading.value = false
}

onMounted(async () => {
  await vehicleStore.fetchVehicles()
  await taskStore.fetchTasks()
  await nextTick()
  await initMap()
  await fetchRealtimePositions()

  // Subscribe to vehicle position updates
  wsOn('vehicle-position', handleVehiclePosition)
})

onUnmounted(() => {
  stopVehicleAnimation()
  wsOff('vehicle-position', handleVehiclePosition)
  if (mapRoute) mapRoute.clearAll()
  markerMap.forEach(e => e.marker.remove())
  markerMap.clear()
  if (map) {
    map.remove()
    map = null
  }
})
</script>

<style scoped>
.vehicle-map-page {
  animation: anim-fade-in var(--duration-slow) var(--ease-out);
}

.map-wrapper {
  position: relative;
  height: calc(100vh - var(--header-height) - 140px);
  min-height: 500px;
  border-radius: 16px;
  overflow: hidden;
  border: 1px solid var(--border);
}

.map-container {
  width: 100%;
  height: 100%;
}

/* 车辆标记样式 */
:deep(.vehicle-marker) {
  background: transparent !important;
  border: none !important;
}

:deep(.marker-dot) {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 3px solid #fff;
  cursor: pointer;
  transition: transform 0.2s;
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
}

:deep(.marker-label) {
  position: absolute;
  top: -20px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(0, 0, 0, 0.75);
  color: #fff;
  font-size: 10px;
  font-weight: 600;
  padding: 1px 5px;
  border-radius: 3px;
  white-space: nowrap;
  pointer-events: none;
  letter-spacing: 0.3px;
}

:deep(.marker-dot:hover) {
  transform: scale(1.3);
}

/* Route endpoint markers */
:deep(.route-endpoint) {
  background: transparent !important;
  border: none !important;
}

:deep(.endpoint-dot) {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  border: 2px solid #fff;
  box-shadow: 0 0 8px rgba(0,0,0,0.5);
}

:deep(.endpoint-start) {
  background: #00ff88;
}

:deep(.endpoint-end) {
  background: #ff3b5c;
}

/* Vehicle route marker */
:deep(.vehicle-route-marker) {
  background: transparent !important;
  border: none !important;
}

:deep(.vehicle-dot) {
  width: 22px;
  height: 22px;
  border-radius: 50%;
  border: 3px solid #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  animation: vehicle-pulse 2s infinite;
}

:deep(.vehicle-dot-inner) {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #fff;
}

@keyframes vehicle-pulse {
  0%, 100% { box-shadow: 0 0 14px currentColor; }
  50% { box-shadow: 0 0 24px currentColor; }
}

/* Progress label */
:deep(.vehicle-progress-label) {
  background: transparent !important;
  border: none !important;
}

:deep(.progress-badge) {
  background: rgba(0, 0, 0, 0.75);
  color: #00d4ff;
  font-size: 11px;
  font-weight: 600;
  padding: 2px 6px;
  border-radius: 4px;
  white-space: nowrap;
  border: 1px solid rgba(0, 212, 255, 0.3);
}

/* AI 路线优化面板 */
.map-ai-panel {
  position: absolute;
  top: 16px;
  left: 16px;
  background: rgba(15, 20, 35, 0.92);
  backdrop-filter: blur(20px);
  border: 1px solid rgba(185, 79, 255, 0.35);
  border-radius: 12px;
  padding: 14px 16px;
  z-index: 1000;
  min-width: 240px;
  max-width: 300px;
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.4);
}
.ai-panel-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 600;
  color: #e2e8f0;
  margin-bottom: 10px;
}
.ai-panel-actions {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-left: auto;
}
.ai-panel-time {
  font-size: 10px;
  color: #94a3b8;
  white-space: nowrap;
}
.ai-refresh-btn {
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 4px;
  color: #c084fc;
  cursor: pointer;
  padding: 2px 6px;
  font-size: 12px;
  line-height: 1;
  transition: all 0.2s;
}
.ai-refresh-btn:hover:not(:disabled) {
  background: rgba(255, 255, 255, 0.2);
}
.ai-refresh-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.ai-pulse-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #a855f7;
  animation: pulse 2s infinite;
}
.ai-panel-body {
  display: flex;
  flex-direction: column;
  gap: 6px;
}
.ai-route-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 6px 8px;
  background: rgba(255, 255, 255, 0.08);
  border-radius: 6px;
  border: 1px solid rgba(255, 255, 255, 0.12);
}
.route-vehicle {
  font-size: 11px;
  font-weight: 600;
  color: #c084fc;
}
.route-suggestion {
  font-size: 12px;
  color: #cbd5e1;
}
.ai-route-loading {
  font-size: 12px;
  color: #94a3b8;
  padding: 8px;
  text-align: center;
}
.ai-route-empty {
  font-size: 12px;
  color: #a855f7;
  padding: 8px;
  text-align: center;
  cursor: pointer;
  border: 1px dashed rgba(168, 85, 247, 0.4);
  border-radius: 6px;
  transition: all 0.2s;
}
.ai-route-empty:hover {
  background: rgba(168, 85, 247, 0.1);
  border-color: rgba(168, 85, 247, 0.6);
}
@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.4; } }

/* 图例 */
.map-legend {
  position: absolute;
  bottom: 20px;
  left: 20px;
  background: var(--bg-glass);
  backdrop-filter: blur(20px);
  border: 1px solid var(--border);
  border-radius: 12px;
  padding: 14px 18px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  z-index: 1000;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 13px;
}

.legend-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  flex-shrink: 0;
}

.legend-label {
  color: var(--text-secondary);
  min-width: 48px;
}

.legend-count {
  color: var(--text-primary);
  font-weight: 600;
  font-size: 14px;
}

.legend-divider {
  height: 1px;
  background: var(--border);
  margin: 4px 0;
}

.legend-toggle {
  cursor: pointer;
}

/* 车辆详情面板 */
.vehicle-detail-panel {
  position: absolute;
  top: 0;
  right: 0;
  width: 320px;
  height: 100%;
  background: var(--bg-glass);
  backdrop-filter: blur(24px);
  border-left: 1px solid var(--border);
  z-index: 1000;
  display: flex;
  flex-direction: column;
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 20px;
  border-bottom: 1px solid var(--border);
}

.panel-header h3 {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
}

.panel-close {
  width: 28px;
  height: 28px;
  border-radius: 6px;
  border: none;
  background: var(--bg-raised);
  color: var(--text-tertiary);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}

.panel-close svg {
  width: 16px;
  height: 16px;
}

.panel-close:hover {
  background: var(--status-red);
  color: white;
}

.panel-body {
  flex: 1;
  padding: 20px;
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.panel-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  border-radius: 8px;
  transition: background 0.2s;
}

.panel-row:hover {
  background: var(--bg-raised);
}

.panel-label {
  font-size: 13px;
  color: var(--text-tertiary);
}

.panel-value {
  font-size: 13px;
  color: var(--text-primary);
  font-weight: 500;
}

.panel-battery {
  display: flex;
  align-items: center;
  gap: 8px;
}

.battery-bar-wrapper {
  width: 80px;
  height: 6px;
  background: var(--bg-raised);
  border-radius: 3px;
  overflow: hidden;
}

.battery-bar-fill {
  height: 100%;
  border-radius: 3px;
  transition: width 0.6s var(--ease-spring-gentle);
}

.bar-green { background: var(--status-teal); box-shadow: 0 0 8px rgba(0, 229, 176, 0.4); }
.bar-orange { background: var(--neon-amber); box-shadow: 0 0 8px rgba(255, 171, 64, 0.4); }
.bar-red { background: var(--neon-coral); box-shadow: 0 0 8px rgba(255, 107, 107, 0.4); }

.panel-footer {
  padding: 16px 20px;
  border-top: 1px solid var(--border);
  display: flex;
  gap: 8px;
}

.panel-footer :deep(.el-button--primary) {
  flex: 1;
  background: linear-gradient(135deg, var(--neon-blue), var(--neon-teal));
  border: none;
}

/* 面板过渡 */
.slide-panel-enter-active { animation: slidePanelIn 0.3s var(--ease-spring); }
.slide-panel-leave-active { animation: slidePanelOut 0.2s ease-out; }
@keyframes slidePanelIn { from { transform: translateX(100%); } to { transform: translateX(0); } }
@keyframes slidePanelOut { from { transform: translateX(0); } to { transform: translateX(100%); } }

@media (max-width: 768px) {
  .vehicle-detail-panel { width: 100%; }
}
</style>
