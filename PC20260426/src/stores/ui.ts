import { defineStore } from 'pinia'
import { ref, watch } from 'vue'

interface RecentItem {
  id: string
  name: string
  path: string
  timestamp: number
}

export const useUiStore = defineStore('ui', () => {
  const pageTitle = ref('QingClaw')
  const sidebarCollapsed = ref(false)
  const loading = ref(false)

  // Favorites and recent access
  const favoriteVehicleIds = ref<string[]>(loadFromStorage('favoriteVehicles', []))
  const recentVehicles = ref<RecentItem[]>(loadFromStorage('recentVehicles', []))

  function loadFromStorage(key: string, defaultValue: any) {
    try {
      const stored = localStorage.getItem(key)
      return stored ? JSON.parse(stored) : defaultValue
    } catch {
      return defaultValue
    }
  }

  function saveToStorage(key: string, value: any) {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {}
  }

  // Watch and persist favorites
  watch(favoriteVehicleIds, (val) => saveToStorage('favoriteVehicles', val), { deep: true })
  watch(recentVehicles, (val) => saveToStorage('recentVehicles', val), { deep: true })

  function setPageTitle(title: string) {
    pageTitle.value = title
    document.title = `${title} - QingClaw`
  }

  function toggleSidebar() {
    sidebarCollapsed.value = !sidebarCollapsed.value
  }

  function setLoading(val: boolean) {
    loading.value = val
  }

  function toggleFavorite(vehicleId: string) {
    const index = favoriteVehicleIds.value.indexOf(vehicleId)
    if (index === -1) {
      favoriteVehicleIds.value.push(vehicleId)
    } else {
      favoriteVehicleIds.value.splice(index, 1)
    }
  }

  function isFavorite(vehicleId: string) {
    return favoriteVehicleIds.value.includes(vehicleId)
  }

  function addRecentVehicle(id: string, name: string, path: string) {
    // Remove if already exists
    recentVehicles.value = recentVehicles.value.filter(v => v.id !== id)
    // Add to front
    recentVehicles.value.unshift({ id, name, path, timestamp: Date.now() })
    // Keep only last 5
    if (recentVehicles.value.length > 5) {
      recentVehicles.value = recentVehicles.value.slice(0, 5)
    }
  }

  function clearRecentVehicles() {
    recentVehicles.value = []
  }

  return {
    pageTitle,
    sidebarCollapsed,
    loading,
    favoriteVehicleIds,
    recentVehicles,
    setPageTitle,
    toggleSidebar,
    setLoading,
    toggleFavorite,
    isFavorite,
    addRecentVehicle,
    clearRecentVehicles
  }
})
