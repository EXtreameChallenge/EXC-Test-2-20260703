import { ref, type Ref } from 'vue'
import { getRouteByTask } from '../api'

interface RouteData {
  id: number
  taskId: string
  startLat: number
  startLng: number
  endLat: number
  endLng: number
  waypoints: Array<{ lat: number; lng: number }>
  totalDistanceM: number
  estimatedDurationS: number
  progressPct: number
  currentLat: number
  currentLng: number
  status: string
}

interface VehiclePosition {
  vehicleId: string
  lat: number
  lng: number
  taskId?: string
  progress?: number
  status?: string
}

export function useMapRoute(map: Ref<any>) {
  const routeLayers = ref<Map<string, any>>(new Map())
  const vehicleMarkers = ref<Map<string, any>>(new Map())
  const routeProgressLines = ref<Map<string, any>>(new Map())
  const vehicleLabels = ref<Map<string, any>>(new Map())

  async function loadRoute(taskId: string) {
    try {
      const res = await getRouteByTask(taskId) as any
      const data = res.data?.data || res.data
      if (!data) return null

      return {
        id: data.id,
        taskId: data.taskId,
        startLat: Number(data.startLat),
        startLng: Number(data.startLng),
        endLat: Number(data.endLat),
        endLng: Number(data.endLng),
        waypoints: parseWaypoints(data.waypoints),
        totalDistanceM: data.totalDistanceM || 0,
        estimatedDurationS: data.estimatedDurationS || 0,
        progressPct: data.progressPct || 0,
        currentLat: data.currentLat ? Number(data.currentLat) : null,
        currentLng: data.currentLng ? Number(data.currentLng) : null,
        status: data.status || 'planned'
      } as RouteData
    } catch {
      return null
    }
  }

  function parseWaypoints(wp: any): Array<{ lat: number; lng: number }> {
    if (!wp) return []
    if (typeof wp === 'string') {
      try { wp = JSON.parse(wp) } catch { return [] }
    }
    if (Array.isArray(wp)) {
      return wp.map((p: any) => ({ lat: Number(p.lat), lng: Number(p.lng) }))
    }
    return []
  }

  function drawRoute(route: RouteData, vehicleColor: string = '#00d4ff') {
    if (!map.value) return
    const L = window.L
    if (!L) return

    const key = route.taskId

    // Remove existing layers for this route
    removeRoute(key)

    // Validate all coordinates are valid numbers
    if (!isFinite(route.startLat) || !isFinite(route.startLng) ||
        !isFinite(route.endLat) || !isFinite(route.endLng)) return

    const allPoints = buildAllPoints(route)
    if (allPoints.length < 2) return

    // Full route - gray dashed line
    const fullPath = L.polyline(allPoints, {
      color: '#666',
      weight: 3,
      dashArray: '10, 8',
      opacity: 0.5
    }).addTo(map.value)

    routeLayers.value.set(key, fullPath)

    // Progress line - colored solid (if route is in progress)
    if (route.status === 'in_progress' && route.progressPct > 0) {
      const progressIdx = Math.floor((route.progressPct / 100) * (allPoints.length - 1))
      const progressPoints = allPoints.slice(0, progressIdx + 1)

      const progressPath = L.polyline(progressPoints, {
        color: vehicleColor,
        weight: 4,
        opacity: 0.9
      }).addTo(map.value)

      routeProgressLines.value.set(key, progressPath)
    }

    // Start marker (green)
    L.marker([route.startLat, route.startLng], {
      icon: L.divIcon({
        className: 'route-endpoint',
        html: `<div class="endpoint-dot endpoint-start"></div>`,
        iconSize: [12, 12],
        iconAnchor: [6, 6]
      })
    }).addTo(map.value).bindTooltip('起点', { permanent: false, direction: 'top' })

    // End marker (red)
    L.marker([route.endLat, route.endLng], {
      icon: L.divIcon({
        className: 'route-endpoint',
        html: `<div class="endpoint-dot endpoint-end"></div>`,
        iconSize: [12, 12],
        iconAnchor: [6, 6]
      })
    }).addTo(map.value).bindTooltip('终点', { permanent: false, direction: 'top' })
  }

  function buildAllPoints(route: RouteData): [number, number][] {
    const points: [number, number][] = []

    if (route.waypoints.length > 0) {
      // Start -> waypoints -> end
      points.push([route.startLat, route.startLng])
      for (const wp of route.waypoints) {
        if (Number.isFinite(wp.lat) && Number.isFinite(wp.lng)) {
          points.push([wp.lat, wp.lng])
        }
      }
      points.push([route.endLat, route.endLng])
    } else {
      // Direct line
      points.push([route.startLat, route.startLng])
      points.push([route.endLat, route.endLng])
    }

    return points
  }

  function removeRoute(taskId: string) {
    const full = routeLayers.value.get(taskId)
    if (full && map.value) {
      full.remove()
    }
    routeLayers.value.delete(taskId)

    const progress = routeProgressLines.value.get(taskId)
    if (progress && map.value) {
      progress.remove()
    }
    routeProgressLines.value.delete(taskId)
  }

  function updateVehicleMarker(position: VehiclePosition, color: string = '#00d4ff') {
    if (!map.value) return
    const L = window.L
    if (!L) return

    const { vehicleId, lat, lng, progress, taskId } = position
    if (!lat || !lng) return

    const existing = vehicleMarkers.value.get(vehicleId)

    if (existing) {
      // Smooth transition to new position
      existing.setLatLng([lat, lng])

      // Update label if present
      const label = vehicleLabels.value.get(vehicleId)
      if (label && progress !== undefined) {
        label.setLatLng([lat, lng])
      }
    } else {
      // Create new marker
      const icon = L.divIcon({
        className: 'vehicle-route-marker',
        html: `<div class="vehicle-dot" style="background:${color};box-shadow:0 0 14px ${color}90">
          <div class="vehicle-dot-inner"></div>
        </div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12]
      })

      const marker = L.marker([lat, lng], { icon })
        .addTo(map.value)

      marker.bindTooltip(vehicleId, { permanent: false, direction: 'top' })
      vehicleMarkers.value.set(vehicleId, marker)

      // Progress label
      if (progress !== undefined) {
        const labelIcon = L.divIcon({
          className: 'vehicle-progress-label',
          html: `<div class="progress-badge">${progress}%</div>`,
          iconSize: [40, 20],
          iconAnchor: [20, -16]
        })
        const label = L.marker([lat, lng], { icon: labelIcon, interactive: false })
          .addTo(map.value)
        vehicleLabels.value.set(vehicleId, label)
      }
    }

    // Update progress line if route is active
    if (taskId && routeProgressLines.value.has(taskId)) {
      updateProgressLine(taskId, lat, lng, color)
    }
  }

  function updateProgressLine(taskId: string, currentLat: number, currentLng: number, color: string) {
    if (!map.value) return
    const L = window.L
    if (!L) return

    // Find the full route points
    const fullRoute = routeLayers.value.get(taskId)
    if (!fullRoute) return

    const fullLatLngs = fullRoute.getLatLngs()
    if (!fullLatLngs || fullLatLngs.length < 2) return

    // Find nearest point index
    let nearestIdx = 0
    let minDist = Infinity
    for (let i = 0; i < fullLatLngs.length; i++) {
      const d = Math.pow(fullLatLngs[i].lat - currentLat, 2) + Math.pow(fullLatLngs[i].lng - currentLng)
      if (d < minDist) { minDist = d; nearestIdx = i }
    }

    // Rebuild progress line up to nearest point
    const existing = routeProgressLines.value.get(taskId)
    if (existing) existing.remove()

    const progressPoints = fullLatLngs.slice(0, nearestIdx + 1)
    progressPoints.push(L.latLng(currentLat, currentLng))

    const progressPath = L.polyline(progressPoints, {
      color,
      weight: 4,
      opacity: 0.9
    }).addTo(map.value)

    routeProgressLines.value.set(taskId, progressPath)
  }

  function removeVehicleMarker(vehicleId: string) {
    const marker = vehicleMarkers.value.get(vehicleId)
    if (marker && map.value) marker.remove()
    vehicleMarkers.value.delete(vehicleId)

    const label = vehicleLabels.value.get(vehicleId)
    if (label && map.value) label.remove()
    vehicleLabels.value.delete(vehicleId)
  }

  function clearAll() {
    routeLayers.value.forEach((layer) => {
      if (map.value) layer.remove()
    })
    routeLayers.value.clear()

    routeProgressLines.value.forEach((layer) => {
      if (map.value) layer.remove()
    })
    routeProgressLines.value.clear()

    vehicleMarkers.value.forEach((marker) => {
      if (map.value) marker.remove()
    })
    vehicleMarkers.value.clear()

    vehicleLabels.value.forEach((label) => {
      if (map.value) label.remove()
    })
    vehicleLabels.value.clear()
  }

  return {
    loadRoute,
    drawRoute,
    removeRoute,
    updateVehicleMarker,
    removeVehicleMarker,
    clearAll,
    routeLayers,
    vehicleMarkers
  }
}
