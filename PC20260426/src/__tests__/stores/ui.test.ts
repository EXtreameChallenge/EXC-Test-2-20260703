import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useUiStore } from '../../stores/ui'

describe('useUiStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    localStorage.clear()
    vi.clearAllMocks()
  })

  describe('initial state', () => {
    it('should have default page title', () => {
      const store = useUiStore()
      expect(store.pageTitle).toBe('QingClaw')
    })

    it('should have sidebar not collapsed', () => {
      const store = useUiStore()
      expect(store.sidebarCollapsed).toBe(false)
    })

    it('should have loading as false', () => {
      const store = useUiStore()
      expect(store.loading).toBe(false)
    })

    it('should have empty favorites by default', () => {
      const store = useUiStore()
      expect(store.favoriteVehicleIds).toEqual([])
    })

    it('should have empty recent vehicles by default', () => {
      const store = useUiStore()
      expect(store.recentVehicles).toEqual([])
    })

    it('should restore favorites from localStorage', () => {
      localStorage.setItem('favoriteVehicles', JSON.stringify(['V001', 'V003']))
      const store = useUiStore()
      expect(store.favoriteVehicleIds).toEqual(['V001', 'V003'])
    })

    it('should restore recent vehicles from localStorage', () => {
      const recentItems = [
        { id: 'V001', name: 'Vehicle 1', path: '/fleet/V001', timestamp: 1000 },
      ]
      localStorage.setItem('recentVehicles', JSON.stringify(recentItems))
      const store = useUiStore()
      expect(store.recentVehicles).toEqual(recentItems)
    })
  })

  describe('setPageTitle', () => {
    it('should update pageTitle and document.title', () => {
      const store = useUiStore()
      store.setPageTitle('Dashboard')

      expect(store.pageTitle).toBe('Dashboard')
      expect(document.title).toBe('Dashboard - QingClaw')
    })
  })

  describe('toggleSidebar', () => {
    it('should toggle sidebarCollapsed from false to true', () => {
      const store = useUiStore()
      expect(store.sidebarCollapsed).toBe(false)

      store.toggleSidebar()
      expect(store.sidebarCollapsed).toBe(true)
    })

    it('should toggle sidebarCollapsed from true to false', () => {
      const store = useUiStore()
      store.sidebarCollapsed = true

      store.toggleSidebar()
      expect(store.sidebarCollapsed).toBe(false)
    })
  })

  describe('setLoading', () => {
    it('should set loading to true', () => {
      const store = useUiStore()
      store.setLoading(true)
      expect(store.loading).toBe(true)
    })

    it('should set loading to false', () => {
      const store = useUiStore()
      store.setLoading(true)
      store.setLoading(false)
      expect(store.loading).toBe(false)
    })
  })

  describe('toggleFavorite', () => {
    it('should add a vehicle to favorites when not already favorited', () => {
      const store = useUiStore()
      store.toggleFavorite('V001')

      expect(store.favoriteVehicleIds).toContain('V001')
    })

    it('should remove a vehicle from favorites when already favorited', () => {
      const store = useUiStore()
      store.toggleFavorite('V001')
      expect(store.favoriteVehicleIds).toContain('V001')

      store.toggleFavorite('V001')
      expect(store.favoriteVehicleIds).not.toContain('V001')
    })

    it('should support multiple favorites', () => {
      const store = useUiStore()
      store.toggleFavorite('V001')
      store.toggleFavorite('V002')
      store.toggleFavorite('V003')

      expect(store.favoriteVehicleIds).toEqual(['V001', 'V002', 'V003'])
    })
  })

  describe('isFavorite', () => {
    it('should return false for non-favorited vehicle', () => {
      const store = useUiStore()
      expect(store.isFavorite('V001')).toBe(false)
    })

    it('should return true for favorited vehicle', () => {
      const store = useUiStore()
      store.toggleFavorite('V001')
      expect(store.isFavorite('V001')).toBe(true)
    })
  })

  describe('addRecentVehicle', () => {
    it('should add a vehicle to the recent list', () => {
      const store = useUiStore()
      store.addRecentVehicle('V001', 'Vehicle 1', '/fleet/V001')

      expect(store.recentVehicles.length).toBe(1)
      expect(store.recentVehicles[0].id).toBe('V001')
      expect(store.recentVehicles[0].name).toBe('Vehicle 1')
      expect(store.recentVehicles[0].path).toBe('/fleet/V001')
      expect(store.recentVehicles[0].timestamp).toBeGreaterThan(0)
    })

    it('should move an existing vehicle to the front when re-added', () => {
      const store = useUiStore()
      store.addRecentVehicle('V001', 'Vehicle 1', '/fleet/V001')
      store.addRecentVehicle('V002', 'Vehicle 2', '/fleet/V002')
      expect(store.recentVehicles[0].id).toBe('V002')

      store.addRecentVehicle('V001', 'Vehicle 1 Updated', '/fleet/V001')

      expect(store.recentVehicles.length).toBe(2)
      expect(store.recentVehicles[0].id).toBe('V001')
      expect(store.recentVehicles[0].name).toBe('Vehicle 1 Updated')
    })

    it('should keep only the last 5 recent vehicles', () => {
      const store = useUiStore()
      for (let i = 1; i <= 7; i++) {
        store.addRecentVehicle(`V${String(i).padStart(3, '0')}`, `Vehicle ${i}`, `/fleet/V${i}`)
      }

      expect(store.recentVehicles.length).toBe(5)
      expect(store.recentVehicles[0].id).toBe('V007') // most recent first
      expect(store.recentVehicles[4].id).toBe('V003')
    })
  })

  describe('clearRecentVehicles', () => {
    it('should clear all recent vehicles', () => {
      const store = useUiStore()
      store.addRecentVehicle('V001', 'Vehicle 1', '/fleet/V001')
      store.addRecentVehicle('V002', 'Vehicle 2', '/fleet/V002')
      expect(store.recentVehicles.length).toBe(2)

      store.clearRecentVehicles()

      expect(store.recentVehicles).toEqual([])
    })
  })

  describe('localStorage persistence', () => {
    it('should persist favorites to localStorage on change', async () => {
      const store = useUiStore()
      store.toggleFavorite('V001')

      // Wait for the watcher to fire
      await vi.dynamicImportSettled()

      const stored = JSON.parse(localStorage.getItem('favoriteVehicles') || '[]')
      expect(stored).toContain('V001')
    })

    it('should handle corrupted localStorage data gracefully', () => {
      localStorage.setItem('favoriteVehicles', 'not-valid-json')
      localStorage.setItem('recentVehicles', 'also-not-valid')

      const store = useUiStore()

      expect(store.favoriteVehicleIds).toEqual([])
      expect(store.recentVehicles).toEqual([])
    })
  })
})
