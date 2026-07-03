import { defineStore } from 'pinia'
import { ref, computed } from 'vue'
import { refreshToken } from '../api'

export const useAuthStore = defineStore('auth', () => {
  // 使用 sessionStorage 替代 localStorage，减少 XSS 窃取令牌的风险窗口
  // TODO: 生产环境应改用 httpOnly cookie 存储令牌
  const token = ref<string>(sessionStorage.getItem('token') || '')
  const user = ref<{ username: string; name: string; role: string } | null>(
    (() => { try { const u = sessionStorage.getItem('user'); return u ? JSON.parse(u) : null } catch { return null } })()
  )

  const isLoggedIn = computed(() => !!token.value)

  const setAuth = (authToken: string, userInfo: { username: string; name: string; role: string }) => {
    token.value = authToken
    user.value = userInfo
    sessionStorage.setItem('token', authToken)
    sessionStorage.setItem('user', JSON.stringify(userInfo))
  }

  const logout = () => {
    token.value = ''
    user.value = null
    sessionStorage.removeItem('token')
    sessionStorage.removeItem('user')
    sessionStorage.removeItem('refreshToken')
  }

  const tryRefreshToken = async () => {
    const rt = sessionStorage.getItem('refreshToken')
    if (!rt) return false
    try {
      const res = await refreshToken(rt)
      const result = res.data
      if (result.code === 200 || result.success) {
        const data = result.data || {}
        token.value = data.accessToken || data.token || ''
        if (data.refreshToken) {
          sessionStorage.setItem('refreshToken', data.refreshToken)
        }
        sessionStorage.setItem('token', token.value)
        return true
      }
    } catch (e: any) {
      console.error('Token refresh failed:', e.message)
    }
    return false
  }

  return {
    token,
    user,
    isLoggedIn,
    setAuth,
    logout,
    tryRefreshToken
  }
})
