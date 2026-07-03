<template>
  <div class="route-picker">
    <div ref="miniMapRef" class="mini-map"></div>
    <div class="picker-hints">
      <span v-if="!originSet" class="hint-text">点击地图设置起点（绿色标记）</span>
      <span v-else-if="!destSet" class="hint-text">点击地图设置终点（红色标记）</span>
      <span v-else class="hint-done">路线已设置，点击地图重置</span>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, watch } from 'vue'
import { t, locale } from '../../i18n'

const originSet = ref(false)
const destSet = ref(false)
const miniMapRef = ref(null)

let map = null
let originMarker = null
let destMarker = null
let routeLine = null
const pendingClicks = { first: null }

onMounted(async () => {
  const L = await import('leaflet')
  if (!miniMapRef.value) return

  map = L.map(miniMapRef.value, {
    center: [35.955, 120.18],
    zoom: 13,
    zoomControl: false,
    attributionControl: false
  })

  L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    maxZoom: 19
  }).addTo(map)

  map.on('click', (e) => {
    const { lat, lng } = e.latlng

    if (!originSet.value) {
      // First click = origin
      if (originMarker) map.removeLayer(originMarker)
      originMarker = L.marker([lat, lng], {
        icon: L.divIcon({
          className: 'route-marker origin-marker',
          html: '<div class="marker-dot origin-dot"></div>',
          iconSize: [16, 16],
          iconAnchor: [8, 8]
        })
      }).addTo(map)
      originSet.value = true
      pendingClicks.first = [lat, lng]
      emit('update:originLat', lat)
      emit('update:originLng', lng)
    } else if (!destSet.value) {
      // Second click = destination
      if (destMarker) map.removeLayer(destMarker)
      destMarker = L.marker([lat, lng], {
        icon: L.divIcon({
          className: 'route-marker dest-marker',
          html: '<div class="marker-dot dest-dot"></div>',
          iconSize: [16, 16],
          iconAnchor: [8, 8]
        })
      }).addTo(map)
      destSet.value = true
      emit('update:destLat', lat)
      emit('update:destLng', lng)

      // Draw preview line
      if (routeLine) map.removeLayer(routeLine)
      routeLine = L.polyline([pendingClicks.first, [lat, lng]], {
        color: '#00d4ff',
        weight: 3,
        dashArray: '8, 6',
        opacity: 0.7
      }).addTo(map)
    } else {
      // Reset
      resetPicker()
    }
  })
})

function resetPicker() {
  if (originMarker && map) map.removeLayer(originMarker)
  if (destMarker && map) map.removeLayer(destMarker)
  if (routeLine && map) map.removeLayer(routeLine)
  originMarker = null
  destMarker = null
  routeLine = null
  originSet.value = false
  destSet.value = false
  pendingClicks.first = null
  emit('update:originLat', null)
  emit('update:originLng', null)
  emit('update:destLat', null)
  emit('update:destLng', null)
}

onUnmounted(() => {
  if (map) {
    map.remove()
    map = null
  }
})
</script>

<style scoped>
.route-picker { width: 100%; }
.mini-map {
  width: 100%;
  height: 200px;
  border-radius: 8px;
  border: 1px solid var(--border);
  overflow: hidden;
}
.picker-hints {
  text-align: center;
  padding: 6px 0;
  font-size: 12px;
}
.hint-text { color: var(--text-tertiary); }
.hint-done { color: #00ff88; }
</style>

<style>
.route-marker { background: none; border: none; }
.marker-dot {
  width: 14px; height: 14px; border-radius: 50%;
  border: 2px solid #fff; box-shadow: 0 0 8px rgba(0,0,0,0.4);
}
.origin-dot { background: #00ff88; }
.dest-dot { background: #ff3b5c; }
</style>
