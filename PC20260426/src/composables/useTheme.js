/**
 * useTheme - Orbit Theme Switching Logic
 * Supports: light / dark / auto modes
 * Backward compatible with existing system
 */

import { ref, watch, onMounted } from 'vue'

const THEME_KEY = 'orbit-theme'
const VALID_THEMES = ['light', 'dark', 'auto']

export function useTheme() {
  // Theme state: 'light' | 'dark' | 'auto'
  const currentTheme = ref('dark') // Default to dark for admin dashboard

  // Initialize from localStorage or system preference
  onMounted(() => {
    const stored = localStorage.getItem(THEME_KEY)
    if (stored && VALID_THEMES.includes(stored)) {
      currentTheme.value = stored
    } else {
      // Default to dark for admin dashboard
      currentTheme.value = 'dark'
    }
    applyTheme(currentTheme.value)
  })

  // Watch for changes and apply
  watch(currentTheme, (newTheme) => {
    applyTheme(newTheme)
  })

  /**
   * Apply theme to document
   */
  function applyTheme(theme) {
    const html = document.documentElement

    // Remove all theme classes
    html.classList.remove('orbit-theme-light', 'orbit-theme-dark')

    if (theme === 'auto') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
      theme = prefersDark ? 'dark' : 'light'
    }

    // Apply theme class
    html.classList.add(`orbit-theme-${theme}`)

    // Store preference
    localStorage.setItem(THEME_KEY, theme)

    // Emit global event for components to react
    window.dispatchEvent(new CustomEvent('orbit-theme-changed', {
      detail: { theme }
    }))
  }

  /**
   * Switch to a specific theme
   */
  function setTheme(theme) {
    if (!VALID_THEMES.includes(theme)) {
      console.warn(`[Orbit] Invalid theme: ${theme}. Use: ${VALID_THEMES.join(', ')}`)
      return
    }
    currentTheme.value = theme
  }

  /**
   * Toggle between light and dark
   */
  function toggleTheme() {
    const next = currentTheme.value === 'dark' ? 'light' : 'dark'
    setTheme(next)
  }

  return {
    currentTheme,
    setTheme,
    toggleTheme
  }
}

/**
 * Global theme initialization
 * Call once at app startup
 */
export function initTheme() {
  const stored = localStorage.getItem(THEME_KEY) || 'dark'
  const theme = VALID_THEMES.includes(stored) ? stored : 'dark'
  
  const html = document.documentElement
  html.classList.add(`orbit-theme-${theme === 'auto' ? 'dark' : theme}`)
}
