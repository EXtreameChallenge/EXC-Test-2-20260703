import { describe, it, expect, vi, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'

vi.mock('../../api', () => ({
  refreshToken: vi.fn(),
}))

import { useAuthStore } from '../../stores/auth'
import { refreshToken } from '../../api'

const mockedRefreshToken = vi.mocked(refreshToken)

describe('useAuthStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    sessionStorage.clear()
    vi.clearAllMocks()
  })

  describe('initial state', () => {
    it('should have empty token and null user by default', () => {
      const store = useAuthStore()
      expect(store.token).toBe('')
      expect(store.user).toBeNull()
      expect(store.isLoggedIn).toBe(false)
    })

    it('should restore token from sessionStorage', () => {
      sessionStorage.setItem('token', 'saved-token')
      const store = useAuthStore()
      expect(store.token).toBe('saved-token')
      expect(store.isLoggedIn).toBe(true)
    })

    it('should restore user from sessionStorage', () => {
      const userInfo = { username: 'admin', name: 'Admin', role: 'superadmin' }
      sessionStorage.setItem('user', JSON.stringify(userInfo))
      const store = useAuthStore()
      expect(store.user).toEqual(userInfo)
    })

    it('should handle corrupted user JSON in sessionStorage', () => {
      sessionStorage.setItem('user', 'invalid-json')
      const store = useAuthStore()
      expect(store.user).toBeNull()
    })
  })

  describe('setAuth', () => {
    it('should set token and user, and persist to sessionStorage', () => {
      const store = useAuthStore()
      const userInfo = { username: 'test', name: 'Test User', role: 'operator' }

      store.setAuth('new-token', userInfo)

      expect(store.token).toBe('new-token')
      expect(store.user).toEqual(userInfo)
      expect(store.isLoggedIn).toBe(true)
      expect(sessionStorage.getItem('token')).toBe('new-token')
      expect(JSON.parse(sessionStorage.getItem('user')!)).toEqual(userInfo)
    })
  })

  describe('logout', () => {
    it('should clear token, user, and sessionStorage entries', () => {
      const store = useAuthStore()
      store.setAuth('token-123', { username: 'test', name: 'Test', role: 'operator' })
      sessionStorage.setItem('refreshToken', 'rt-123')

      store.logout()

      expect(store.token).toBe('')
      expect(store.user).toBeNull()
      expect(store.isLoggedIn).toBe(false)
      expect(sessionStorage.getItem('token')).toBeNull()
      expect(sessionStorage.getItem('user')).toBeNull()
      expect(sessionStorage.getItem('refreshToken')).toBeNull()
    })
  })

  describe('tryRefreshToken', () => {
    it('should return false if no refresh token in sessionStorage', async () => {
      const store = useAuthStore()
      const result = await store.tryRefreshToken()
      expect(result).toBe(false)
      expect(mockedRefreshToken).not.toHaveBeenCalled()
    })

    it('should return true and update token on successful refresh', async () => {
      sessionStorage.setItem('refreshToken', 'old-rt')
      mockedRefreshToken.mockResolvedValueOnce({
        data: {
          code: 200,
          data: {
            accessToken: 'new-access-token',
            refreshToken: 'new-refresh-token',
          },
        },
      } as any)

      const store = useAuthStore()
      const result = await store.tryRefreshToken()

      expect(result).toBe(true)
      expect(store.token).toBe('new-access-token')
      expect(sessionStorage.getItem('token')).toBe('new-access-token')
      expect(sessionStorage.getItem('refreshToken')).toBe('new-refresh-token')
    })

    it('should handle success response with token field instead of accessToken', async () => {
      sessionStorage.setItem('refreshToken', 'old-rt')
      mockedRefreshToken.mockResolvedValueOnce({
        data: {
          success: true,
          data: {
            token: 'fallback-token',
          },
        },
      } as any)

      const store = useAuthStore()
      const result = await store.tryRefreshToken()

      expect(result).toBe(true)
      expect(store.token).toBe('fallback-token')
    })

    it('should return false on API failure', async () => {
      sessionStorage.setItem('refreshToken', 'old-rt')
      mockedRefreshToken.mockRejectedValueOnce(new Error('Network error'))

      const store = useAuthStore()
      const result = await store.tryRefreshToken()

      expect(result).toBe(false)
    })

    it('should return false when response code is not 200 and not success', async () => {
      sessionStorage.setItem('refreshToken', 'old-rt')
      mockedRefreshToken.mockResolvedValueOnce({
        data: {
          code: 401,
          success: false,
        },
      } as any)

      const store = useAuthStore()
      const result = await store.tryRefreshToken()

      expect(result).toBe(false)
    })

    it('should not overwrite refreshToken if none returned', async () => {
      sessionStorage.setItem('refreshToken', 'existing-rt')
      mockedRefreshToken.mockResolvedValueOnce({
        data: {
          code: 200,
          data: {
            accessToken: 'new-access-token',
          },
        },
      } as any)

      const store = useAuthStore()
      await store.tryRefreshToken()

      expect(sessionStorage.getItem('refreshToken')).toBe('existing-rt')
    })
  })
})
