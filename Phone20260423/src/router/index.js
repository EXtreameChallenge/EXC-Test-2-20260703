import { createRouter, createWebHashHistory } from 'vue-router'

const routes = [
  { path: '/', redirect: '/fleet' },
  { path: '/fleet', name: 'fleet', component: { render: () => null }, meta: { requiresAuth: true } },
  { path: '/chat', name: 'chat', component: { render: () => null }, meta: { requiresAuth: true } },
  { path: '/profile', name: 'profile', component: { render: () => null }, meta: { requiresAuth: true } }
]

const router = createRouter({
  history: createWebHashHistory(),
  routes
})

router.beforeEach((to, from) => {
  const token = localStorage.getItem('token')
  if (to.meta.requiresAuth && !token) {
    // No token — let the app handle showing login overlay
    return false
  }
  // Validate JWT expiry if token exists
  if (token) {
    try {
      const payload = JSON.parse(atob(token.split('.')[1]))
      if (payload.exp && payload.exp * 1000 < Date.now()) {
        localStorage.removeItem('token')
        localStorage.removeItem('refreshToken')
        // Let the app handle showing login overlay
        return false
      }
    } catch {
      localStorage.removeItem('token')
      localStorage.removeItem('refreshToken')
      return false
    }
  }
})

export default router
