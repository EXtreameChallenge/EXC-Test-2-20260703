import { describe, it, expect, vi, beforeEach } from 'vitest'
import { store, roleConfig } from '../store/index.js'

// Mock api.js
vi.mock('../api.js', () => ({
  login: vi.fn(),
  register: vi.fn(),
  refreshToken: vi.fn()
}))

// Mock useToast
const mockShowToast = vi.fn()
vi.mock('../composables/useToast.js', () => ({
  useToast: () => ({
    showToast: mockShowToast,
    toastVisible: { value: false },
    toastTitle: { value: '' },
    toastDetail: { value: '' }
  })
}))

// Mock useFleet
const mockLoadVehicles = vi.fn().mockResolvedValue(undefined)
const mockLoadAlerts = vi.fn().mockResolvedValue(undefined)
const mockLoadCompanyInfo = vi.fn().mockResolvedValue(undefined)
vi.mock('../composables/useFleet.js', () => ({
  useFleet: () => ({
    loadVehiclesFromBackend: mockLoadVehicles,
    loadAlertsFromBackend: mockLoadAlerts,
    loadCompanyInfo: mockLoadCompanyInfo
  })
}))

// Mock useWebSocket
const mockWsConnect = vi.fn()
const mockWsDisconnect = vi.fn()
vi.mock('../composables/useWebSocket.js', () => ({
  useWebSocket: () => ({
    connect: mockWsConnect,
    disconnect: mockWsDisconnect
  })
}))

import { useAuth } from '../composables/useAuth.js'
import * as api from '../api.js'

describe('useAuth', () => {
  let auth

  beforeEach(() => {
    auth = useAuth()
    store.currentUser.name = '张运营'
    store.currentUser.role = 'admin'
    store.currentUser.permissions = roleConfig.admin.permissions
    store.currentUser.level = 'A级'
    store.currentUser.phone = '13800000001'
    store.showLogin = false
    localStorage.clear()
    vi.clearAllMocks()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('handleLogin', () => {
    it('sets user data and returns success on valid login', async () => {
      api.login.mockResolvedValue({
        data: {
          data: {
            accessToken: 'test-token-123',
            refreshToken: 'refresh-123',
            user: { name: '李操作', role: 'operator', phone: '13900000001' }
          }
        }
      })

      const result = await auth.handleLogin('13900000001', 'password123')
      expect(result).toEqual({ success: true })
      expect(store.currentUser.name).toBe('李操作')
      expect(store.currentUser.role).toBe('operator')
      expect(store.currentUser.permissions).toEqual(roleConfig.operator.permissions)
      expect(store.currentUser.level).toBe('B级')
      expect(store.currentUser.phone).toBe('13900000001')
      expect(localStorage.getItem('token')).toBe('test-token-123')
      expect(localStorage.getItem('refreshToken')).toBe('refresh-123')
    })

    it('handles login with token field name "token"', async () => {
      api.login.mockResolvedValue({
        data: {
          data: {
            token: 'simple-token',
            username: 'testuser',
            role: 'driver'
          }
        }
      })

      const result = await auth.handleLogin('testuser', 'pass')
      expect(result).toEqual({ success: true })
      expect(localStorage.getItem('token')).toBe('simple-token')
      expect(store.currentUser.name).toBe('testuser')
      expect(store.currentUser.role).toBe('driver')
    })

    it('uses account name when user name is missing', async () => {
      api.login.mockResolvedValue({
        data: {
          data: {
            accessToken: 'token-abc',
            user: { role: 'viewer' }
          }
        }
      })

      const result = await auth.handleLogin('13800000000', 'pass')
      expect(result).toEqual({ success: true })
      expect(store.currentUser.name).toBe('13800000000')
    })

    it('trims login account', async () => {
      api.login.mockResolvedValue({
        data: {
          data: {
            accessToken: 'token',
            user: { name: 'User', role: 'admin' }
          }
        }
      })

      await auth.handleLogin('  13800000000  ', 'pass')
      expect(api.login).toHaveBeenCalledWith('13800000000', 'pass')
    })

    it('returns error on login failure', async () => {
      api.login.mockRejectedValue({
        response: { data: { message: '密码错误' } }
      })

      const result = await auth.handleLogin('user', 'wrong')
      expect(result).toEqual({ success: false, error: '密码错误' })
    })

    it('returns generic error on network failure', async () => {
      api.login.mockRejectedValue(new Error('Network error'))

      const result = await auth.handleLogin('user', 'pass')
      expect(result.success).toBe(false)
      expect(result.error).toContain('账号或密码错误')
    })

    it('sets showLogin to false on successful login', async () => {
      store.showLogin = true
      api.login.mockResolvedValue({
        data: {
          data: {
            accessToken: 'token',
            user: { name: 'User', role: 'admin' }
          }
        }
      })

      await auth.handleLogin('user', 'pass')
      expect(store.showLogin).toBe(false)
    })

    it('calls loadVehiclesFromBackend after login', async () => {
      api.login.mockResolvedValue({
        data: {
          data: {
            accessToken: 'token',
            user: { name: 'User', role: 'admin' }
          }
        }
      })

      await auth.handleLogin('user', 'pass')
      expect(mockLoadVehicles).toHaveBeenCalled()
    })

    it('calls ws.connect after login', async () => {
      api.login.mockResolvedValue({
        data: {
          data: {
            accessToken: 'token',
            user: { name: 'User', role: 'admin' }
          }
        }
      })

      await auth.handleLogin('user', 'pass')
      expect(mockWsConnect).toHaveBeenCalled()
    })
  })

  describe('handleRegister', () => {
    it('registers successfully and sets user data', async () => {
      api.register.mockResolvedValue({
        data: {
          data: {
            accessToken: 'reg-token',
            refreshToken: 'reg-refresh'
          }
        }
      })

      const result = await auth.handleRegister('新用户', '13800000002', 'pass123', 'operator')
      expect(result).toEqual({ success: true })
      expect(store.currentUser.name).toBe('新用户')
      expect(store.currentUser.role).toBe('operator')
      expect(store.currentUser.permissions).toEqual(roleConfig.operator.permissions)
      expect(store.currentUser.level).toBe('B级')
      expect(store.currentUser.phone).toBe('13800000002')
      expect(localStorage.getItem('token')).toBe('reg-token')
    })

    it('calls api.register with correct arguments', async () => {
      api.register.mockResolvedValue({
        data: { data: { accessToken: 't' } }
      })

      await auth.handleRegister('用户', '13800000002', 'pass', 'driver')
      expect(api.register).toHaveBeenCalledWith('13800000002', 'pass', '用户', '13800000002', 'driver')
    })

    it('trims name and phone', async () => {
      api.register.mockResolvedValue({
        data: { data: { accessToken: 't' } }
      })

      await auth.handleRegister('  张三  ', '  13800000002  ', 'pass', 'admin')
      expect(store.currentUser.name).toBe('张三')
      expect(store.currentUser.phone).toBe('13800000002')
    })

    it('returns error for already registered phone', async () => {
      api.register.mockRejectedValue({
        response: { data: { message: '该手机号已存在' } }
      })

      const result = await auth.handleRegister('用户', '13800000002', 'pass', 'admin')
      expect(result).toEqual({ success: false, error: '该手机号已注册', field: 'phone' })
    })

    it('returns error for other registration failures', async () => {
      api.register.mockRejectedValue({
        response: { data: { message: '服务器错误' } }
      })

      const result = await auth.handleRegister('用户', '13800000002', 'pass', 'admin')
      expect(result).toEqual({ success: false, error: '服务器错误' })
    })

    it('returns generic error on network failure', async () => {
      api.register.mockRejectedValue(new Error('Network'))

      const result = await auth.handleRegister('用户', '13800000002', 'pass', 'admin')
      expect(result.success).toBe(false)
      expect(result.error).toContain('注册失败')
    })

    it('calls showToast on success', async () => {
      api.register.mockResolvedValue({
        data: { data: { accessToken: 't' } }
      })

      await auth.handleRegister('新用户', '13800000002', 'pass', 'admin')
      expect(mockShowToast).toHaveBeenCalledWith('注册成功', '欢迎，新用户！')
    })
  })

  describe('handleLogout', () => {
    it('shows login and clears tokens', () => {
      localStorage.setItem('token', 'test')
      localStorage.setItem('refreshToken', 'test-refresh')

      auth.handleLogout()
      expect(store.showLogin).toBe(true)
      expect(localStorage.getItem('token')).toBeNull()
      expect(localStorage.getItem('refreshToken')).toBeNull()
    })

    it('calls ws.disconnect', () => {
      auth.handleLogout()
      expect(mockWsDisconnect).toHaveBeenCalled()
    })
  })

  describe('enterApp', () => {
    it('sets showLogin to false', () => {
      store.showLogin = true
      auth.enterApp()
      expect(store.showLogin).toBe(false)
    })

    it('loads vehicles, alerts, and company info', () => {
      auth.enterApp()
      expect(mockLoadVehicles).toHaveBeenCalled()
      expect(mockLoadAlerts).toHaveBeenCalled()
      expect(mockLoadCompanyInfo).toHaveBeenCalled()
    })

    it('connects websocket', () => {
      auth.enterApp()
      expect(mockWsConnect).toHaveBeenCalled()
    })

    it('renders scene when renderSceneFn provided', () => {
      const renderScene = vi.fn()
      auth.enterApp(undefined, undefined, renderScene)
      expect(renderScene).toHaveBeenCalled()
    })
  })
})
